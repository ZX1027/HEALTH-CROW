(function () {
  "use strict";

  const STORAGE_KEY = "healthgrow.v1";
  const TASK_IDS = ["activity", "bp", "med", "diet"];
  const MED_TIMES = ["morning", "noon", "evening", "bedtime"];
  const MEAL_SLOTS = ["breakfast", "lunch", "dinner", "snack", "lateSnack"];
  const MAX_PHOTO_SIZE = 12 * 1024 * 1024;
  const MAX_PHOTO_DATA_URL_LENGTH = 160 * 1024;
  const TASK_TITLES = {
    activity: "活動一下",
    bp: "血壓紀錄",
    med: "照顧小提醒",
    diet: "彩虹餐桌"
  };
  const SCENARIO_BANK = window.HEALTHGROW_SCENARIO_BANK;
  const SCENARIOS = Array.isArray(SCENARIO_BANK)
    ? Object.fromEntries(SCENARIO_BANK.map(function (scenario) { return [scenario.id, scenario]; }))
    : {};
  const POINT_COSTS = { water: 10, plant: 20, expand: 30, upgrade: 40 };
  const ACTION_TITLES = { water: "澆水", plant: "種植", expand: "擴建", upgrade: "升級" };
  let state = createInitialState();
  let currentScenario = "fire";
  let currentQuestionIndex = 0;
  let currentScenarioStepIndex = 0;
  let scenarioIsPlaying = false;
  let scenarioTimer = null;
  let storageIssue = "";
  let invalidStoredData = false;
  let dietPhotoDate = "";
  let dietPhotos = {};
  const processingMealPhotos = new Set();

  function createInitialState() {
    return {
      version: 1,
      records: [],
      attempts: [],
      rewards: [],
      garden: { capacity: 1, plants: [{ id: "plant1", level: 1, waterCount: 0 }] },
      spends: []
    };
  }

  function isValidState(value) {
    return value && value.version === 1 &&
      Array.isArray(value.records) && Array.isArray(value.attempts) &&
      Array.isArray(value.rewards) && Array.isArray(value.spends) &&
      value.garden && Number.isInteger(value.garden.capacity) &&
      value.garden.capacity >= 1 && Array.isArray(value.garden.plants) &&
      value.garden.plants.length <= value.garden.capacity &&
      value.garden.plants.every(function (plant) {
        return plant && typeof plant.id === "string" &&
          Number.isInteger(plant.level) && plant.level >= 1 &&
          Number.isInteger(plant.waterCount) && plant.waterCount >= 0;
      }) &&
      value.records.every(function (record) {
        return record && typeof record.date === "string" &&
          TASK_IDS.includes(record.taskId) && typeof record.completed === "boolean";
      }) &&
      value.rewards.every(function (reward) {
        return reward && typeof reward.key === "string" &&
          typeof reward.date === "string" && Number.isInteger(reward.points) &&
          reward.points === 10;
      }) &&
      value.spends.every(function (spend) {
        return spend && Number.isInteger(spend.cost) && spend.cost > 0;
      });
  }

  function loadState() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === null) return;
      const parsed = JSON.parse(saved);
      if (!isValidState(parsed)) {
        invalidStoredData = true;
        storageIssue = "找到無法辨識或版本不相容的資料。為避免覆蓋紀錄，操作已暫停；若確定不需要保留，請按下方按鈕並再次確認。";
        return;
      }
      state = parsed;
    } catch (error) {
      invalidStoredData = true;
      storageIssue = "讀取本機紀錄失敗，資料尚未被修改。請確認瀏覽器允許本機儲存；若資料損壞，請使用下方的重新開始按鈕。";
    }
  }

  function today() {
    const now = new Date();
    return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
  }

  function cloneState() {
    return JSON.parse(JSON.stringify(state));
  }

  function recordsForToday() {
    const date = today();
    return state.records.filter(function (record) { return record.date === date; });
  }

  function todayRecord(taskId) {
    return state.records.find(function (record) {
      return record.date === today() && record.taskId === taskId;
    });
  }

  function activeRecord(taskId) {
    return state.records.find(function (record) {
      return record.date === today() && record.taskId === taskId && record.completed;
    });
  }

  function completedCount() {
    return recordsForToday().filter(function (record) { return record.completed; }).length;
  }

  function balance() {
    return state.rewards.reduce(function (sum, reward) { return sum + reward.points; }, 0) -
      state.spends.reduce(function (sum, spend) { return sum + spend.cost; }, 0);
  }

  function pointsForDate(date) {
    return state.rewards.filter(function (reward) { return reward.date === date; })
      .reduce(function (sum, reward) { return sum + reward.points; }, 0);
  }

  function streakDays() {
    const rewardedDays = new Set(state.rewards.map(function (reward) { return reward.date; }));
    let cursor = today();
    if (!rewardedDays.has(cursor)) cursor = addDays(cursor, -1);
    let count = 0;
    while (rewardedDays.has(cursor)) {
      count += 1;
      cursor = addDays(cursor, -1);
    }
    return count;
  }

  function addDays(date, amount) {
    const parts = date.split("-").map(Number);
    const value = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + amount));
    return [value.getUTCFullYear(), String(value.getUTCMonth() + 1).padStart(2, "0"), String(value.getUTCDate()).padStart(2, "0")].join("-");
  }

  function addReward(next, key, date) {
    if (next.rewards.some(function (reward) { return reward.key === key; })) return false;
    const todayTotal = next.rewards.filter(function (reward) { return reward.date === date; })
      .reduce(function (sum, reward) { return sum + reward.points; }, 0);
    if (todayTotal >= 70) return false;
    next.rewards.push({ key: key, date: date, points: 10 });
    return true;
  }

  function commit(next, successMessage) {
    if (invalidStoredData) {
      announce(storageIssue);
      return false;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (error) {
      announce("儲存失敗，畫面和原有紀錄都未更新。請檢查瀏覽器的本機儲存空間或權限後再試。", true);
      return false;
    }
    state = next;
    storageIssue = "";
    renderAll();
    if (successMessage) announce(successMessage);
    return true;
  }

  function announce(message, isError) {
    const target = document.getElementById("app-message");
    target.textContent = message;
    target.hidden = !message;
    target.classList.toggle("is-error", Boolean(isError));
  }

  function setFormMessage(taskId, message, isError) {
    const target = document.querySelector('[data-message-for="' + taskId + '"]');
    target.textContent = message || "";
    target.classList.toggle("is-error", Boolean(isError));
  }

  function setGardenMessage(message, isError) {
    const target = document.getElementById("garden-message");
    target.textContent = message || "";
    target.classList.toggle("is-error", Boolean(isError));
  }

  function renderDate() {
    const date = new Date();
    document.getElementById("today-date").textContent = new Intl.DateTimeFormat("zh-TW", {
      year: "numeric", month: "long", day: "numeric", weekday: "long"
    }).format(date);
  }

  function renderTasks() {
    const todayRecords = recordsForToday();
    TASK_IDS.forEach(function (taskId) {
      const record = todayRecords.find(function (item) { return item.taskId === taskId; });
      const status = document.querySelector('[data-status-for="' + taskId + '"]');
      const cancel = document.querySelector('[data-cancel-task="' + taskId + '"]');
      const form = document.querySelector('[data-task-form="' + taskId + '"]');
      const isComplete = Boolean(record && record.completed);
      const isNotApplicable = Boolean(record && record.taskId === "med" &&
        record.value && record.value.status === "notApplicable");
      const legacyMedication = Boolean(record && record.taskId === "med" &&
        record.value && record.value.status === "recorded" && !Array.isArray(record.value.times));
      const hasDietPhotos = Boolean(taskId === "diet" && record && record.value &&
        record.value.photos && Object.keys(record.value.photos).length);
      status.textContent = isComplete
        ? (legacyMedication ? "舊版已記錄" : "完成啦！")
        : (isNotApplicable ? "今天不適用" : (hasDietPhotos ? "照片已記錄" : "待出發"));
      status.classList.toggle("is-done", isComplete);
      cancel.hidden = !isComplete;
      form.querySelectorAll('input[type="radio"]').forEach(function (input) {
        input.checked = Boolean(record && record.value && record.value.activityType === input.value);
      });
      if (taskId === "bp") {
        form.elements.systolic.value = record && record.value ? record.value.systolic : "";
        form.elements.diastolic.value = record && record.value ? record.value.diastolic : "";
      }
      if (taskId === "med") {
        const times = record && record.value && Array.isArray(record.value.times)
          ? record.value.times
          : [];
        form.querySelectorAll('input[name="medTimes"]').forEach(function (input) {
          input.checked = times.includes(input.value);
        });
      }
      if (taskId === "diet") {
        form.elements.reviewed.checked = Boolean(record && record.value && record.value.reviewed);
        renderDietPhotos(record);
      }
    });
    const count = completedCount();
    document.getElementById("progress-count").textContent = count + " / 4";
    document.getElementById("progress-bar").value = count;
  }

  function renderGarden() {
    const points = balance();
    document.getElementById("garden-points").textContent = points;
    document.getElementById("garden-capacity").textContent = state.garden.capacity + " 格";
    const grid = document.getElementById("garden-grid");
    grid.replaceChildren();
    for (let index = 0; index < state.garden.capacity; index += 1) {
      const plant = state.garden.plants[index];
      const slot = document.createElement("div");
      slot.className = "plant-slot" + (plant ? "" : " is-empty");
      if (plant) {
        const image = document.createElement("img");
        image.src = "../assets/images/plant-chibi-stage-" + Math.min(plant.level, 3) + ".svg";
        image.alt = "第 " + plant.level + " 階植物，已澆水 " + plant.waterCount + " 次";
        const label = document.createElement("span");
        label.textContent = "Lv." + plant.level + " 花花・澆水 " + plant.waterCount + " 次";
        slot.append(image, label);
      } else {
        slot.textContent = "空花圃";
      }
      grid.appendChild(slot);
    }
    const select = document.getElementById("plant-select");
    const selected = select.value;
    select.replaceChildren();
    if (state.garden.plants.length === 0) {
      const empty = document.createElement("option");
      empty.value = "";
      empty.textContent = "花園裡還沒有植物";
      select.appendChild(empty);
    } else {
      state.garden.plants.forEach(function (plant, index) {
        const option = document.createElement("option");
        option.value = plant.id;
        option.textContent = "植物 " + (index + 1) + "（第 " + plant.level + " 階）";
        select.appendChild(option);
      });
      if (state.garden.plants.some(function (plant) { return plant.id === selected; })) select.value = selected;
    }
  }

  function renderAttempts() {
    const list = document.getElementById("attempt-list");
    list.replaceChildren();
    const attempts = state.attempts.slice().reverse().slice(0, 8);
    document.getElementById("attempt-count").textContent = state.attempts.length
      ? "已保存 " + state.attempts.length + " 次練習（最多顯示最近 8 次）。"
      : "目前還沒有闖關紀錄。";
    attempts.forEach(function (attempt) {
      const scenario = SCENARIOS[attempt.scenarioId];
      const question = scenario && Array.isArray(scenario.questions)
        ? scenario.questions.find(function (item) { return item.id === attempt.questionId; })
        : null;
      const item = document.createElement("li");
      const answer = question && question.options[attempt.optionIndex];
      const result = attempt.draftOnly
        ? (attempt.correct ? "符合草稿答案" : "與草稿答案不同")
        : (attempt.correct ? "符合流程示範" : "再看看流程說明");
      item.textContent = attempt.date + "・" + (scenario ? scenario.title : "安全情境") +
        (question ? "・" + question.prompt : "") + "・" + result +
        (answer ? "（" + answer + "）" : "") + "・不收星星";
      list.appendChild(item);
    });
  }

  function stopScenarioAnimation() {
    if (scenarioTimer !== null) {
      window.clearInterval(scenarioTimer);
      scenarioTimer = null;
    }
    scenarioIsPlaying = false;
  }

  function renderScenarioAnimation(scenario) {
    const step = scenario.animationSteps[currentScenarioStepIndex];
    const video = document.getElementById("scenario-video");
    const stage = document.createElement("div");
    stage.className = "storyboard-stage";
    stage.dataset.storyboardScenario = scenario.id;
    stage.setAttribute("role", "img");
    stage.setAttribute("aria-label", step.caption);
    const icon = document.createElement("span");
    icon.className = "storyboard-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = step.icon;
    const caption = document.createElement("p");
    caption.className = "storyboard-caption";
    caption.textContent = step.caption;
    stage.append(icon, caption);
    video.replaceChildren(stage);
    document.getElementById("scenario-step-status").textContent =
      "第 " + (currentScenarioStepIndex + 1) + " / " + scenario.animationSteps.length + " 幕";
    const play = document.getElementById("scenario-play");
    play.textContent = scenarioIsPlaying ? "暫停動畫" : "播放情境";
    play.setAttribute("aria-pressed", String(scenarioIsPlaying));
  }

  function startScenarioAnimation(scenario) {
    if (currentScenarioStepIndex >= scenario.animationSteps.length - 1) {
      currentScenarioStepIndex = 0;
    }
    scenarioIsPlaying = true;
    renderScenarioAnimation(scenario);
    scenarioTimer = window.setInterval(function () {
      if (currentScenarioStepIndex >= scenario.animationSteps.length - 1) {
        stopScenarioAnimation();
      } else {
        currentScenarioStepIndex += 1;
      }
      renderScenarioAnimation(scenario);
    }, 3200);
  }

  function renderScenario() {
    const scenario = SCENARIOS[currentScenario];
    const video = document.getElementById("scenario-video");
    const keyPoints = document.getElementById("scenario-key-points");
    const source = document.getElementById("scenario-source");
    const submit = document.getElementById("scenario-submit");
    stopScenarioAnimation();
    currentScenarioStepIndex = 0;
    if (!scenario || !Array.isArray(scenario.questions) || scenario.questions.length !== 5 ||
        !Array.isArray(scenario.animationSteps) || scenario.animationSteps.length !== 3 ||
        scenario.animationSteps.some(function (step) {
          return !step || typeof step.icon !== "string" || typeof step.caption !== "string";
        })) {
      document.getElementById("scenario-title").textContent = "安全題庫暫時無法載入";
      document.getElementById("scenario-video-caption").textContent = "";
      document.getElementById("scenario-prompt").textContent = "請重新整理頁面，或聯絡管理者檢查題庫。";
      document.getElementById("scenario-question-count").textContent = "";
      video.replaceChildren();
      keyPoints.replaceChildren();
      source.hidden = true;
      submit.disabled = true;
      document.getElementById("scenario-options").replaceChildren();
      document.getElementById("scenario-feedback").hidden = true;
      document.getElementById("scenario-previous").disabled = true;
      document.getElementById("scenario-next").disabled = true;
      document.getElementById("scenario-play").disabled = true;
      document.getElementById("scenario-replay").disabled = true;
      document.getElementById("scenario-step-status").textContent = "";
      document.getElementById("scenario-message").textContent = "安全題庫載入失敗，練習已暫停。";
      document.getElementById("scenario-message").classList.add("is-error");
      return;
    }

    document.getElementById("scenario-title").textContent = scenario.title;
    document.getElementById("scenario-review-status").textContent = scenario.reviewStatus;
    document.getElementById("scenario-play").disabled = false;
    document.getElementById("scenario-replay").disabled = false;
    renderScenarioAnimation(scenario);
    const videoCaption = document.getElementById("scenario-video-caption");
    videoCaption.replaceChildren();
    const videoLink = document.createElement("a");
    videoLink.href = scenario.videoUrl;
    videoLink.target = "_blank";
    videoLink.rel = "noopener noreferrer";
    videoLink.textContent = "另開官方原片（YouTube）";
    videoCaption.append(videoLink, document.createTextNode("・" + scenario.videoTitle));
    keyPoints.replaceChildren();
    scenario.keyPoints.forEach(function (point) {
      const item = document.createElement("li");
      item.textContent = point;
      keyPoints.appendChild(item);
    });
    source.href = scenario.sourceUrl;
    source.textContent = scenario.sourceTitle;
    source.hidden = false;
    submit.disabled = false;
    currentQuestionIndex = 0;
    renderQuestion();
  }

  function renderQuestion() {
    const scenario = SCENARIOS[currentScenario];
    if (!scenario || !Array.isArray(scenario.questions)) return;
    const question = scenario.questions[currentQuestionIndex];
    document.getElementById("scenario-question-count").textContent =
      "第 " + (currentQuestionIndex + 1) + " 題 / " + scenario.questions.length;
    document.getElementById("scenario-prompt").textContent = question.prompt;
    const options = document.getElementById("scenario-options");
    options.replaceChildren();
    const legend = document.createElement("legend");
    legend.textContent = "選擇你認為合適的答案";
    options.appendChild(legend);
    question.options.forEach(function (text, index) {
      const label = document.createElement("label");
      label.className = "scenario-option";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "scenarioAnswer";
      input.value = String(index);
      input.required = true;
      const span = document.createElement("span");
      span.textContent = text;
      label.append(input, span);
      options.appendChild(label);
    });
    const feedback = document.getElementById("scenario-feedback");
    feedback.hidden = true;
    feedback.classList.remove("is-wrong");
    document.getElementById("scenario-previous").disabled = currentQuestionIndex === 0;
    document.getElementById("scenario-next").disabled = currentQuestionIndex === scenario.questions.length - 1;
    const message = document.getElementById("scenario-message");
    message.textContent = "";
    message.classList.remove("is-error");
  }

  function renderAll() {
    renderDate();
    renderTasks();
    renderGarden();
    renderAttempts();
    document.getElementById("header-points").textContent = balance();
    document.getElementById("today-earned").textContent = pointsForDate(today()) + " 顆星";
    document.getElementById("streak-count").textContent = streakDays() + " 天";
    const warning = document.getElementById("storage-warning");
    warning.hidden = !storageIssue;
    document.getElementById("storage-warning-text").textContent = storageIssue;
  }

  function readTaskValue(taskId, form) {
    if (taskId === "activity") {
      const chosen = form.querySelector('input[name="activityType"]:checked');
      if (!chosen) return { error: "請選擇步行或替代活動；也可以先略過。" };
      return { value: { activityType: chosen.value }, completed: true };
    }
    if (taskId === "bp") {
      const systolic = form.elements.systolic.value.trim();
      const diastolic = form.elements.diastolic.value.trim();
      if (!/^[1-9]\d*$/.test(systolic) || !/^[1-9]\d*$/.test(diastolic)) {
        return { error: "請輸入兩個正整數；需要時也可以略過。" };
      }
      if (Number(systolic) <= Number(diastolic)) {
        return { error: "收縮壓需大於舒張壓，請檢查輸入；本欄位不會判讀健康狀況。" };
      }
      return { value: { systolic: Number(systolic), diastolic: Number(diastolic) }, completed: true };
    }
    if (taskId === "med") {
      const times = Array.from(form.querySelectorAll('input[name="medTimes"]:checked'))
        .map(function (input) { return input.value; });
      if (!times.length || times.some(function (time) { return !MED_TIMES.includes(time); })) {
        return { error: "請勾選今天已依個人安排完成的時段；沒有安排可略過。" };
      }
      return { value: { times: times }, completed: true };
    }
    if (taskId === "diet") {
      if (processingMealPhotos.size) return { error: "照片正在整理中，請稍後再完成任務。" };
      if (!form.elements.reviewed.checked) return { error: "勾選已檢視後才能儲存；也可以先略過。" };
      return {
        value: { reviewed: true, photos: Object.assign({}, dietPhotos) },
        completed: true
      };
    }
    return { error: "找不到這項任務，請重新整理頁面。" };
  }

  function saveTask(taskId, form) {
    const result = readTaskValue(taskId, form);
    if (result.error) {
      setFormMessage(taskId, result.error, true);
      return;
    }
    const date = today();
    const next = cloneState();
    const existing = next.records.find(function (record) {
      return record.date === date && record.taskId === taskId;
    });
    const previousCompleted = Boolean(existing && existing.completed);
    const record = {
      date: date,
      taskId: taskId,
      value: result.value,
      completed: result.completed
    };
    if (existing) Object.assign(existing, record);
    else next.records.push(record);
    const earned = result.completed && !previousCompleted
      ? addReward(next, date + ":health:" + taskId, date)
      : false;
    const success = result.completed
      ? "完成「" + TASK_TITLES[taskId] + "」！" + (earned ? "收下 10 顆星星！" : "這次沒有新增星星。")
      : "已記下「" + TASK_TITLES[taskId] + "」今天不適用，不計入任務完成或星星獎勵。";
    if (!commit(next, success)) {
      setFormMessage(taskId, "本機儲存失敗，紀錄未更新。請檢查瀏覽器儲存空間或權限後再試。", true);
      return;
    }
    if (taskId === "diet") {
      renderDietPhotos(todayRecord("diet"));
    }
    if (earned) {
      const card = document.querySelector('[data-task-card="' + taskId + '"]');
      card.classList.remove("reward-pop");
      void card.offsetWidth;
      card.classList.add("reward-pop");
      card.addEventListener("animationend", function () {
        card.classList.remove("reward-pop");
      }, { once: true });
    }
    setFormMessage(taskId, success, false);
  }

  function renderDietPhotos(record) {
    const date = today();
    if (dietPhotoDate !== date) {
      dietPhotoDate = date;
      const savedPhotos = record && record.value && record.value.photos;
      dietPhotos = savedPhotos && typeof savedPhotos === "object" ? Object.assign({}, savedPhotos) : {};
    }
    MEAL_SLOTS.forEach(function (meal) {
      const photo = dietPhotos[meal];
      const preview = document.querySelector('[data-meal-preview="' + meal + '"]');
      const status = document.querySelector('[data-meal-photo-status="' + meal + '"]');
      const remove = document.querySelector('[data-remove-meal-photo="' + meal + '"]');
      preview.hidden = !photo;
      if (photo) preview.src = photo;
      else preview.removeAttribute("src");
      status.textContent = photo ? "已保存照片" : "尚未拍照";
      remove.hidden = !photo;
    });
  }

  function saveDietPhotos(photos) {
    const date = today();
    const next = cloneState();
    let record = next.records.find(function (item) {
      return item.date === date && item.taskId === "diet";
    });
    if (record) {
      const value = record.value && typeof record.value === "object" ? record.value : {};
      record.value = Object.assign({}, value, { photos: photos });
    } else {
      record = {
        date: date,
        taskId: "diet",
        value: { reviewed: false, photos: photos },
        completed: false
      };
      next.records.push(record);
    }
    if (!commit(next, "餐點照片已保存到本機。")) return false;
    dietPhotoDate = date;
    dietPhotos = Object.assign({}, photos);
    renderDietPhotos(todayRecord("diet"));
    return true;
  }

  function compressMealPhoto(file) {
    return new Promise(function (resolve, reject) {
      if (!file.type.startsWith("image/")) {
        reject(new Error("請選擇圖片檔案。"));
        return;
      }
      if (file.size > MAX_PHOTO_SIZE) {
        reject(new Error("照片原始檔超過 12 MB，請先選擇較小的照片。"));
        return;
      }
      const imageUrl = window.URL.createObjectURL(file);
      const image = new window.Image();
      image.onload = function () {
        try {
          const longestSide = Math.max(image.naturalWidth, image.naturalHeight);
          if (!longestSide) throw new Error("無法讀取照片尺寸。");
          let scale = Math.min(1, 720 / longestSide);
          let quality = 0.68;
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");
          if (!context) throw new Error("瀏覽器無法整理照片。");
          let dataUrl = "";
          for (let attempt = 0; attempt < 5; attempt += 1) {
            canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
            context.fillStyle = "#fff";
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            dataUrl = canvas.toDataURL("image/jpeg", quality);
            if (dataUrl.length <= MAX_PHOTO_DATA_URL_LENGTH) break;
            scale *= 0.82;
            quality = Math.max(0.5, quality - 0.04);
          }
          if (dataUrl.length > MAX_PHOTO_DATA_URL_LENGTH) {
            throw new Error("照片仍太大，請改選較小的圖片。");
          }
          resolve(dataUrl);
        } catch (error) {
          reject(error);
        } finally {
          window.URL.revokeObjectURL(imageUrl);
        }
      };
      image.onerror = function () {
        window.URL.revokeObjectURL(imageUrl);
        reject(new Error("照片無法讀取，請改選其他圖片。"));
      };
      image.src = imageUrl;
    });
  }

  function cancelTask(taskId) {
    if (!window.confirm("確定取消今天的「" + TASK_TITLES[taskId] + "」任務完成嗎？已收下的星星不會收回。")) return;
    const next = cloneState();
    const record = next.records.find(function (item) {
      return item.date === today() && item.taskId === taskId;
    });
    if (!record) return;
    record.completed = false;
    if (commit(next, "已取消今天的任務完成；已收下的星星不會收回。")) {
      setFormMessage(taskId, "已取消今天的任務完成；已收下的星星不會收回。", false);
    }
  }

  function submitScenario(form) {
    const scenario = SCENARIOS[currentScenario];
    const question = scenario && scenario.questions[currentQuestionIndex];
    if (!scenario || !question) {
      announce("找不到這個安全情境，請重新選擇。");
      return;
    }
    const chosen = form.querySelector('input[name="scenarioAnswer"]:checked');
    if (!chosen) {
      announce("請先選擇一個答案。", true);
      return;
    }
    const optionIndex = Number(chosen.value);
    if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= question.options.length) {
      announce("答案選項無效，請重新選擇。", true);
      return;
    }
    const correct = optionIndex === question.correctIndex;
    const next = cloneState();
    next.attempts.push({
      date: today(),
      scenarioId: currentScenario,
      questionId: question.id,
      optionIndex: optionIndex,
      correct: correct,
      submittedAt: new Date().toISOString(),
      draftOnly: true
    });
    if (!commit(next, "草稿練習已保存，不計星星；題目與解析仍待專業審查。")) {
      const message = document.getElementById("scenario-message");
      message.textContent = "本機儲存失敗，練習紀錄未更新。";
      message.classList.add("is-error");
      return;
    }
    const feedback = document.getElementById("scenario-feedback");
    feedback.hidden = false;
    feedback.classList.toggle("is-wrong", !correct);
    feedback.replaceChildren();
    const heading = document.createElement("strong");
    heading.textContent = correct ? "符合草稿設定的建議答案" : "與草稿設定的建議答案不同";
    const explanation = document.createElement("p");
    explanation.textContent = question.explanation + " 此草稿尚待專業審查，不是實際應變指引。";
    feedback.append(heading, explanation);
  }

  function moveQuestion(amount) {
    const scenario = SCENARIOS[currentScenario];
    if (!scenario || !Array.isArray(scenario.questions)) return;
    const nextIndex = currentQuestionIndex + amount;
    if (nextIndex < 0 || nextIndex >= scenario.questions.length) return;
    currentQuestionIndex = nextIndex;
    renderQuestion();
  }

  function gardenAction(action) {
    const cost = POINT_COSTS[action];
    if (!cost) {
      setGardenMessage("無法辨識這個花園操作。", true);
      return;
    }
    const selectedId = document.getElementById("plant-select").value;
    const selectedPlant = state.garden.plants.find(function (plant) { return plant.id === selectedId; });
    if ((action === "water" || action === "upgrade") && !selectedPlant) {
      setGardenMessage("請先選擇一株植物。", true);
      return;
    }
    if (action === "plant" && state.garden.plants.length >= state.garden.capacity) {
      setGardenMessage("花圃沒有空位囉！擴建後才能種新朋友，星星沒有減少。", true);
      return;
    }
    if (balance() < cost) {
      setGardenMessage("星星不夠，本次沒有花掉星星。完成適合自己的任務，就能慢慢收集！", true);
      return;
    }
    if (!window.confirm("要" + ACTION_TITLES[action] + "嗎？需要花掉 " + cost + " 顆星星。")) return;
    const next = cloneState();
    const plant = next.garden.plants.find(function (item) { return item.id === selectedId; });
    if (action === "water") plant.waterCount += 1;
    if (action === "plant") {
      const nextId = next.garden.plants.reduce(function (max, item) {
        const match = /^plant(\d+)$/.exec(item.id);
        return match ? Math.max(max, Number(match[1])) : max;
      }, 0) + 1;
      next.garden.plants.push({ id: "plant" + nextId, level: 1, waterCount: 0 });
    }
    if (action === "expand") next.garden.capacity += 1;
    if (action === "upgrade") plant.level += 1;
    next.spends.push({
      id: "spend-" + Date.now() + "-" + next.spends.length,
      action: action,
      plantId: action === "water" || action === "upgrade" ? selectedId : null,
      cost: cost,
      at: new Date().toISOString()
    });
    if (commit(next, "")) setGardenMessage(action + "完成！花掉 " + cost + " 顆星星。", false);
    else setGardenMessage("本機儲存失敗，花園沒有變更。", true);
  }

  function clearData() {
    if (processingMealPhotos.size) {
      announce("照片正在整理中，請稍後再清除資料。", true);
      return;
    }
    if (!window.confirm("確定清除這部裝置上的所有健康紀錄、練習和花園資料？此操作無法復原。")) return;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      announce("無法清除本機資料。請檢查瀏覽器儲存權限後再試。", true);
      return;
    }
    state = createInitialState();
    storageIssue = "";
    invalidStoredData = false;
    dietPhotoDate = "";
    dietPhotos = {};
    renderAll();
    announce("本機紀錄已清除，花園已重新開始。");
  }

  function switchView(viewName) {
    const validViews = ["today", "safety", "garden"];
    if (!validViews.includes(viewName)) return;
    document.querySelectorAll(".view").forEach(function (view) {
      view.hidden = view.id !== "view-" + viewName;
    });
    document.querySelectorAll(".nav-button").forEach(function (button) {
      const active = button.dataset.view === viewName;
      button.classList.toggle("is-active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    if (viewName === "safety") {
      renderScenario();
    } else {
      stopScenarioAnimation();
      if (SCENARIOS[currentScenario]) renderScenarioAnimation(SCENARIOS[currentScenario]);
    }
    renderDate();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function bindMealPhotoEvents() {
    document.querySelectorAll("[data-meal-photo]").forEach(function (input) {
      input.addEventListener("change", async function () {
        const meal = input.dataset.mealPhoto;
        const file = input.files && input.files[0];
        if (!file) return;
        let processed = false;
        let failureMessage = "";
        processingMealPhotos.add(meal);
        input.disabled = true;
        setFormMessage("diet", "正在整理" + meal + "照片……", false);
        try {
          const photos = Object.assign({}, dietPhotos);
          photos[meal] = await compressMealPhoto(file);
          processed = saveDietPhotos(photos);
        } catch (error) {
          failureMessage = error.message;
        } finally {
          processingMealPhotos.delete(meal);
          input.disabled = false;
          input.value = "";
          renderDietPhotos(todayRecord("diet"));
        }
        if (processed) {
          setFormMessage("diet", "照片已保存到本機。", false);
        } else {
          setFormMessage("diet", failureMessage || "照片未保存，請檢查本機儲存空間後再試。", true);
        }
      });
    });
    document.querySelectorAll("[data-remove-meal-photo]").forEach(function (button) {
      button.addEventListener("click", function () {
        const meal = button.dataset.removeMealPhoto;
        if (processingMealPhotos.has(meal)) return;
        const photos = Object.assign({}, dietPhotos);
        delete photos[meal];
        if (saveDietPhotos(photos)) {
          setFormMessage("diet", "照片已移除並保存。", false);
        } else {
          setFormMessage("diet", "照片移除未保存，請檢查本機儲存空間後再試。", true);
        }
      });
    });
  }

  function bindEvents() {
    document.querySelectorAll("[data-task-form]").forEach(function (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        saveTask(form.dataset.taskForm, form);
      });
    });
    document.querySelectorAll("[data-cancel-task]").forEach(function (button) {
      button.addEventListener("click", function () { cancelTask(button.dataset.cancelTask); });
    });
    bindMealPhotoEvents();
    document.querySelectorAll(".nav-button").forEach(function (button) {
      button.addEventListener("click", function () { switchView(button.dataset.view); });
    });
    document.querySelectorAll("[data-go-view]").forEach(function (button) {
      button.addEventListener("click", function () { switchView(button.dataset.goView); });
    });
    document.querySelectorAll("[data-scenario]").forEach(function (button) {
      button.addEventListener("click", function () {
        if (!SCENARIOS[button.dataset.scenario]) {
          announce("找不到這個情境，請重新整理頁面。");
          return;
        }
        currentScenario = button.dataset.scenario;
        document.querySelectorAll("[data-scenario]").forEach(function (item) {
          item.classList.toggle("is-selected", item === button);
          item.setAttribute("aria-pressed", String(item === button));
        });
        renderScenario();
      });
    });
    document.getElementById("scenario-play").addEventListener("click", function () {
      const scenario = SCENARIOS[currentScenario];
      if (!scenario) return;
      if (scenarioIsPlaying) {
        stopScenarioAnimation();
        renderScenarioAnimation(scenario);
      } else {
        startScenarioAnimation(scenario);
      }
    });
    document.getElementById("scenario-replay").addEventListener("click", function () {
      const scenario = SCENARIOS[currentScenario];
      if (!scenario) return;
      stopScenarioAnimation();
      currentScenarioStepIndex = 0;
      startScenarioAnimation(scenario);
    });
    document.getElementById("scenario-form").addEventListener("submit", function (event) {
      event.preventDefault();
      submitScenario(event.currentTarget);
    });
    document.getElementById("scenario-previous").addEventListener("click", function () { moveQuestion(-1); });
    document.getElementById("scenario-next").addEventListener("click", function () { moveQuestion(1); });
    document.querySelectorAll("[data-garden-action]").forEach(function (button) {
      button.addEventListener("click", function () { gardenAction(button.dataset.gardenAction); });
    });
    document.getElementById("clear-data").addEventListener("click", clearData);
    document.getElementById("reset-data").addEventListener("click", clearData);
    window.addEventListener("focus", function () { renderAll(); });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) renderAll();
    });
  }

  loadState();
  bindEvents();
  renderAll();
  renderScenario();
}());
