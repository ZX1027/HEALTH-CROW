(function () {
  "use strict";

  const STORAGE_KEY = "healthgrow.v1";
  const TASK_IDS = ["activity", "bp", "med", "diet"];
  const TASK_TITLES = {
    activity: "活動一下",
    bp: "血壓紀錄",
    med: "用藥紀錄",
    diet: "飲食自我檢視"
  };
  const SCENARIOS = {
    fire: { title: "公共場所火災", options: ["只當作操作示範，不作為實際指引", "直接依這個未審核範例採取行動"], correctIndex: 0 },
    quake: { title: "地震", options: ["只當作操作示範，不作為實際指引", "直接依這個未審核範例採取行動"], correctIndex: 0 },
    fraud: { title: "疑似詐騙", options: ["只當作操作示範，不作為實際指引", "直接依這個未審核範例採取行動"], correctIndex: 0 }
  };
  const POINT_COSTS = { water: 10, plant: 20, expand: 30, upgrade: 40 };
  const ACTION_TITLES = { water: "澆水", plant: "種植", expand: "擴建", upgrade: "升級" };
  let state = createInitialState();
  let currentScenario = "fire";
  let storageIssue = "";
  let invalidStoredData = false;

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
      status.textContent = isComplete ? "已完成" : (isNotApplicable ? "今天不適用" : "尚未完成");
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
        form.elements.status.value = record && record.value ? record.value.status : "";
      }
      if (taskId === "diet") {
        form.elements.reviewed.checked = Boolean(record && record.value && record.value.reviewed);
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
        image.src = "../assets/images/plant-stage-" + Math.min(plant.level, 3) + ".svg";
        image.alt = "第 " + plant.level + " 階植物，已澆水 " + plant.waterCount + " 次";
        const label = document.createElement("span");
        label.textContent = "第 " + plant.level + " 階・澆水 " + plant.waterCount + " 次";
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
      : "目前尚無練習紀錄。";
    attempts.forEach(function (attempt) {
      const scenario = SCENARIOS[attempt.scenarioId];
      const item = document.createElement("li");
      const answer = scenario && scenario.options[attempt.optionIndex];
      item.textContent = attempt.date + "・" + (scenario ? scenario.title : "安全情境") +
        "・" + (attempt.correct ? "符合流程示範" : "再看看流程說明") +
        (answer ? "（" + answer + "）" : "") + "・不計點";
      list.appendChild(item);
    });
  }

  function renderScenario() {
    const scenario = SCENARIOS[currentScenario];
    document.getElementById("scenario-title").textContent = scenario.title;
    document.getElementById("scenario-prompt").textContent =
      "流程展示題：關於「" + scenario.title + "」，這個尚未審核的範例應該如何使用？";
    const options = document.getElementById("scenario-options");
    options.replaceChildren();
    const legend = document.createElement("legend");
    legend.textContent = "選擇你認為合適的答案";
    options.appendChild(legend);
    scenario.options.forEach(function (text, index) {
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
  }

  function renderAll() {
    renderDate();
    renderTasks();
    renderGarden();
    renderAttempts();
    document.getElementById("header-points").textContent = balance();
    document.getElementById("today-earned").textContent = pointsForDate(today()) + " 點";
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
      const status = form.elements.status.value;
      if (status !== "recorded" && status !== "notApplicable") {
        return { error: "請選擇一個選項，或先略過。" };
      }
      return { value: { status: status }, completed: status === "recorded" };
    }
    if (taskId === "diet") {
      if (!form.elements.reviewed.checked) return { error: "勾選已檢視後才能儲存；也可以先略過。" };
      return { value: { reviewed: true }, completed: true };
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
      ? "已儲存「" + TASK_TITLES[taskId] + "」。" + (earned ? "首次完成獲得 10 點。" : "本次沒有新增點數。")
      : "已儲存「" + TASK_TITLES[taskId] + "」的今天不適用紀錄，不計入完成或點數。";
    if (!commit(next, success)) return;
    setFormMessage(taskId, success, false);
  }

  function cancelTask(taskId) {
    if (!window.confirm("確定取消今天的「" + TASK_TITLES[taskId] + "」完成紀錄嗎？已獲得的點數不會追回。")) return;
    const next = cloneState();
    const record = next.records.find(function (item) {
      return item.date === today() && item.taskId === taskId;
    });
    if (!record) return;
    record.completed = false;
    if (commit(next, "已取消今天的完成狀態；既有點數不會追回。")) {
      setFormMessage(taskId, "已取消今天的完成狀態；既有點數不會追回。", false);
    }
  }

  function submitScenario(form) {
    const scenario = SCENARIOS[currentScenario];
    if (!scenario) {
      announce("找不到這個安全情境，請重新選擇。");
      return;
    }
    const chosen = form.querySelector('input[name="scenarioAnswer"]:checked');
    if (!chosen) {
      announce("請先選擇一個答案。", true);
      return;
    }
    const optionIndex = Number(chosen.value);
    if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= scenario.options.length) {
      announce("答案選項無效，請重新選擇。", true);
      return;
    }
    const correct = optionIndex === scenario.correctIndex;
    const next = cloneState();
    next.attempts.push({
      date: today(),
      scenarioId: currentScenario,
      optionIndex: optionIndex,
      correct: correct,
      submittedAt: new Date().toISOString(),
      demoOnly: true
    });
    if (!commit(next, "本次流程練習已保存，不計點，也不是實際應變建議。")) return;
    const feedback = document.getElementById("scenario-feedback");
    feedback.hidden = false;
    feedback.classList.toggle("is-wrong", !correct);
    feedback.replaceChildren();
    const heading = document.createElement("strong");
    heading.textContent = correct ? "你選對了流程示範答案" : "這是流程示範題，請再看看說明";
    const explanation = document.createElement("p");
    explanation.textContent = "這不是經審核的安全指引。正式內容需由專業人員核對；實際情況請依所在地官方資訊求助。";
    feedback.append(heading, explanation);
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
      setGardenMessage("花園沒有空格；擴建後才能種植。沒有扣點。", true);
      return;
    }
    if (balance() < cost) {
      setGardenMessage("點數不足；本次沒有扣點。完成合適的健康紀錄可慢慢累積。", true);
      return;
    }
    if (!window.confirm("要" + ACTION_TITLES[action] + "嗎？將使用 " + cost + " 點。")) return;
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
    if (commit(next, "")) setGardenMessage(action + "完成，已使用 " + cost + " 點。", false);
  }

  function clearData() {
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
    if (viewName === "safety") renderScenario();
    renderDate();
    window.scrollTo({ top: 0, behavior: "smooth" });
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
        });
        renderScenario();
      });
    });
    document.getElementById("scenario-form").addEventListener("submit", function (event) {
      event.preventDefault();
      submitScenario(event.currentTarget);
    });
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
