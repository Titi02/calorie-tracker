/* ========================================
   CaloBurn — Application Logic
   ======================================== */

(() => {
  'use strict';

  // ---- Constants ----
  const STORAGE_KEYS = {
    ENTRIES: 'caloburn_entries',
    SETTINGS: 'caloburn_settings',
  };

  const DEFAULT_SETTINGS = {
    calorieGoal: 2000,
    proteinGoal: 150,
    carbsGoal: 250,
    fatGoal: 65,
  };

  const MEAL_ICONS = {
    breakfast: '🌅',
    lunch: '☀️',
    dinner: '🌙',
    snack: '🍿',
  };

  const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // ---- State ----
  let settings = { ...DEFAULT_SETTINGS };
  let entries = [];
  let activeFilter = 'all';

  // ---- Helpers ----
  function getTodayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  function getDateKey(date) {
    return date.toISOString().slice(0, 10);
  }

  function formatTime(isoString) {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // ---- Storage ----
  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (raw) {
        const parsed = JSON.parse(raw);
        settings = { ...DEFAULT_SETTINGS, ...parsed };
      }
    } catch {
      settings = { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }

  function loadEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ENTRIES);
      entries = raw ? JSON.parse(raw) : [];
    } catch {
      entries = [];
    }
  }

  function saveEntries() {
    localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
  }

  // ---- Data Queries ----
  function getTodayEntries() {
    const today = getTodayKey();
    return entries.filter((e) => e.date === today);
  }

  function getTodayTotals() {
    const todayEntries = getTodayEntries();
    return todayEntries.reduce(
      (acc, e) => ({
        calories: acc.calories + (e.calories || 0),
        protein: acc.protein + (e.protein || 0),
        carbs: acc.carbs + (e.carbs || 0),
        fat: acc.fat + (e.fat || 0),
        count: acc.count + 1,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, count: 0 }
    );
  }

  function getWeekData() {
    const today = new Date();
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = getDateKey(d);
      const dayEntries = entries.filter((e) => e.date === key);
      const total = dayEntries.reduce((sum, e) => sum + (e.calories || 0), 0);
      data.push({
        dayLabel: DAY_LABELS[d.getDay()],
        dateKey: key,
        total,
        isToday: i === 0,
      });
    }
    return data;
  }

  // ---- DOM Refs ----
  const dom = {};

  function cacheDom() {
    dom.dateDisplay = document.getElementById('date-display');
    dom.btnSettings = document.getElementById('btn-settings');
    dom.settingsModal = document.getElementById('settings-modal');
    dom.btnCloseSettings = document.getElementById('btn-close-settings');
    dom.btnSaveSettings = document.getElementById('btn-save-settings');
    dom.btnClearAll = document.getElementById('btn-clear-all-data');
    dom.inputCalorieGoal = document.getElementById('input-calorie-goal');
    dom.inputProteinGoal = document.getElementById('input-protein-goal');
    dom.inputCarbsGoal = document.getElementById('input-carbs-goal');
    dom.inputFatGoal = document.getElementById('input-fat-goal');
    dom.ringProgress = document.getElementById('ring-progress');
    dom.ringCaloriesConsumed = document.getElementById('ring-calories-consumed');
    dom.ringCaloriesGoal = document.getElementById('ring-calories-goal');
    dom.remainingCalories = document.getElementById('remaining-calories');
    dom.totalEntries = document.getElementById('total-entries');
    dom.proteinConsumed = document.getElementById('protein-consumed');
    dom.proteinGoalDisplay = document.getElementById('protein-goal-display');
    dom.carbsConsumed = document.getElementById('carbs-consumed');
    dom.carbsGoalDisplay = document.getElementById('carbs-goal-display');
    dom.fatConsumed = document.getElementById('fat-consumed');
    dom.fatGoalDisplay = document.getElementById('fat-goal-display');
    dom.barProtein = document.getElementById('bar-protein');
    dom.barCarbs = document.getElementById('bar-carbs');
    dom.barFat = document.getElementById('bar-fat');
    dom.formAddEntry = document.getElementById('form-add-entry');
    dom.inputFoodName = document.getElementById('input-food-name');
    dom.inputCalories = document.getElementById('input-calories');
    dom.selectMealType = document.getElementById('select-meal-type');
    dom.inputProtein = document.getElementById('input-protein');
    dom.inputCarbs = document.getElementById('input-carbs');
    dom.inputFat = document.getElementById('input-fat');
    dom.foodLogList = document.getElementById('food-log-list');
    dom.emptyState = document.getElementById('empty-state');
    dom.mealFilterTabs = document.getElementById('meal-filter-tabs');
    dom.weeklyChart = document.getElementById('weekly-chart');
    dom.toastContainer = document.getElementById('toast-container');
  }

  // ---- Rendering ----
  function renderDate() {
    const now = new Date();
    const options = { weekday: 'short', month: 'short', day: 'numeric' };
    dom.dateDisplay.textContent = now.toLocaleDateString('en-US', options);
  }

  function renderRing(totals) {
    const consumed = totals.calories;
    const goal = settings.calorieGoal;
    const pct = Math.min(consumed / goal, 1);
    const circumference = 2 * Math.PI * 78; // r=78
    const offset = circumference - pct * circumference;

    dom.ringProgress.style.strokeDasharray = circumference;
    dom.ringProgress.style.strokeDashoffset = offset;
    dom.ringCaloriesConsumed.textContent = consumed;
    dom.ringCaloriesGoal.textContent = goal;
    dom.remainingCalories.textContent = Math.max(goal - consumed, 0);
    dom.totalEntries.textContent = totals.count;
  }

  function renderMacros(totals) {
    // Protein
    dom.proteinConsumed.textContent = Math.round(totals.protein);
    dom.proteinGoalDisplay.textContent = settings.proteinGoal;
    dom.barProtein.style.width =
      Math.min((totals.protein / settings.proteinGoal) * 100, 100) + '%';

    // Carbs
    dom.carbsConsumed.textContent = Math.round(totals.carbs);
    dom.carbsGoalDisplay.textContent = settings.carbsGoal;
    dom.barCarbs.style.width =
      Math.min((totals.carbs / settings.carbsGoal) * 100, 100) + '%';

    // Fat
    dom.fatConsumed.textContent = Math.round(totals.fat);
    dom.fatGoalDisplay.textContent = settings.fatGoal;
    dom.barFat.style.width =
      Math.min((totals.fat / settings.fatGoal) * 100, 100) + '%';
  }

  function createEntryElement(entry) {
    const el = document.createElement('div');
    el.className = 'food-entry';
    el.dataset.id = entry.id;
    el.dataset.meal = entry.mealType;

    el.innerHTML = `
      <div class="entry-icon ${entry.mealType}">${MEAL_ICONS[entry.mealType] || '🍽️'}</div>
      <div class="entry-details">
        <div class="entry-name">${escapeHtml(entry.name)}</div>
        <div class="entry-meta">
          <span class="entry-meal-type">${entry.mealType}</span>
          <span class="entry-time">${formatTime(entry.timestamp)}</span>
        </div>
      </div>
      <div class="entry-macros">
        <div class="entry-macro">
          <span class="entry-macro-value">${Math.round(entry.protein || 0)}</span>
          <span class="entry-macro-label">Protein</span>
        </div>
        <div class="entry-macro">
          <span class="entry-macro-value">${Math.round(entry.carbs || 0)}</span>
          <span class="entry-macro-label">Carbs</span>
        </div>
        <div class="entry-macro">
          <span class="entry-macro-value">${Math.round(entry.fat || 0)}</span>
          <span class="entry-macro-label">Fat</span>
        </div>
      </div>
      <div class="entry-calories">
        <span class="entry-cal-value">${entry.calories}</span>
        <span class="entry-cal-label">kcal</span>
      </div>
      <button class="entry-delete" title="Delete entry" aria-label="Delete ${escapeHtml(entry.name)}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
        </svg>
      </button>
    `;

    // Delete handler
    el.querySelector('.entry-delete').addEventListener('click', () => {
      deleteEntry(entry.id);
    });

    return el;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function renderFoodLog() {
    const todayEntries = getTodayEntries();
    let filtered = todayEntries;
    if (activeFilter !== 'all') {
      filtered = todayEntries.filter((e) => e.mealType === activeFilter);
    }

    dom.foodLogList.innerHTML = '';

    if (filtered.length === 0) {
      dom.emptyState.classList.add('visible');
    } else {
      dom.emptyState.classList.remove('visible');
      // Sort newest first
      filtered
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .forEach((entry, i) => {
          const el = createEntryElement(entry);
          el.style.animationDelay = `${i * 0.05}s`;
          dom.foodLogList.appendChild(el);
        });
    }
  }

  function renderWeeklyChart() {
    const weekData = getWeekData();
    const maxCal = Math.max(...weekData.map((d) => d.total), settings.calorieGoal);
    dom.weeklyChart.innerHTML = '';

    weekData.forEach((day) => {
      const pct = maxCal > 0 ? (day.total / maxCal) * 100 : 0;
      const wrapper = document.createElement('div');
      wrapper.className = 'weekly-bar-wrapper';

      wrapper.innerHTML = `
        <span class="weekly-bar-value">${day.total > 0 ? day.total : ''}</span>
        <div class="weekly-bar-track">
          <div class="weekly-bar ${day.isToday ? 'today' : ''}" style="height: 0%"></div>
        </div>
        <span class="weekly-bar-label ${day.isToday ? 'today' : ''}">${day.dayLabel}</span>
      `;

      dom.weeklyChart.appendChild(wrapper);

      // Animate bar after a short delay
      requestAnimationFrame(() => {
        setTimeout(() => {
          wrapper.querySelector('.weekly-bar').style.height = `${Math.max(pct, 2)}%`;
        }, 100);
      });
    });
  }

  function renderSettingsForm() {
    dom.inputCalorieGoal.value = settings.calorieGoal;
    dom.inputProteinGoal.value = settings.proteinGoal;
    dom.inputCarbsGoal.value = settings.carbsGoal;
    dom.inputFatGoal.value = settings.fatGoal;
  }

  function renderAll() {
    renderDate();
    const totals = getTodayTotals();
    renderRing(totals);
    renderMacros(totals);
    renderFoodLog();
    renderWeeklyChart();
  }

  // ---- Actions ----
  function addEntry(data) {
    const entry = {
      id: generateId(),
      name: data.name.trim(),
      calories: parseInt(data.calories, 10) || 0,
      protein: parseFloat(data.protein) || 0,
      carbs: parseFloat(data.carbs) || 0,
      fat: parseFloat(data.fat) || 0,
      mealType: data.mealType,
      date: getTodayKey(),
      timestamp: new Date().toISOString(),
    };

    entries.push(entry);
    saveEntries();
    renderAll();
    showToast(`${entry.name} added — ${entry.calories} kcal`, 'success');
  }

  function deleteEntry(id) {
    const entry = entries.find((e) => e.id === id);
    if (!entry) return;

    // Animate out
    const el = dom.foodLogList.querySelector(`[data-id="${id}"]`);
    if (el) {
      el.style.transition = 'all 0.3s ease-out';
      el.style.opacity = '0';
      el.style.transform = 'translateX(40px)';
      el.addEventListener('transitionend', () => {
        entries = entries.filter((e) => e.id !== id);
        saveEntries();
        renderAll();
        showToast(`${entry.name} removed`, 'info');
      }, { once: true });
    } else {
      entries = entries.filter((e) => e.id !== id);
      saveEntries();
      renderAll();
    }
  }

  function clearAllData() {
    if (!confirm('Are you sure you want to delete ALL data? This cannot be undone.')) return;
    entries = [];
    settings = { ...DEFAULT_SETTINGS };
    saveEntries();
    saveSettings();
    renderSettingsForm();
    renderAll();
    closeSettingsModal();
    showToast('All data cleared', 'error');
  }

  // ---- Toast ----
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('hiding');
      toast.addEventListener('animationend', () => toast.remove(), { once: true });
    }, 2800);
  }

  // ---- Settings Modal ----
  function openSettingsModal() {
    renderSettingsForm();
    dom.settingsModal.classList.add('active');
    dom.inputCalorieGoal.focus();
  }

  function closeSettingsModal() {
    dom.settingsModal.classList.remove('active');
  }

  function handleSaveSettings() {
    const cal = parseInt(dom.inputCalorieGoal.value, 10);
    const prot = parseInt(dom.inputProteinGoal.value, 10);
    const carbs = parseInt(dom.inputCarbsGoal.value, 10);
    const fat = parseInt(dom.inputFatGoal.value, 10);

    if (cal && cal >= 500 && cal <= 10000) settings.calorieGoal = cal;
    if (prot >= 0 && prot <= 500) settings.proteinGoal = prot;
    if (carbs >= 0 && carbs <= 800) settings.carbsGoal = carbs;
    if (fat >= 0 && fat <= 300) settings.fatGoal = fat;

    saveSettings();
    renderAll();
    closeSettingsModal();
    showToast('Settings saved', 'success');
  }

  // ---- Event Handlers ----
  function handleFormSubmit(e) {
    e.preventDefault();

    const name = dom.inputFoodName.value.trim();
    const calories = dom.inputCalories.value;

    if (!name || !calories) {
      showToast('Please enter a food name and calories', 'error');
      return;
    }

    addEntry({
      name,
      calories,
      protein: dom.inputProtein.value,
      carbs: dom.inputCarbs.value,
      fat: dom.inputFat.value,
      mealType: dom.selectMealType.value,
    });

    // Reset form
    dom.formAddEntry.reset();
    dom.inputFoodName.focus();

    // Set meal type to reasonable guess based on time of day
    autoSelectMealType();
  }

  function handleFilterClick(e) {
    const tab = e.target.closest('.tab');
    if (!tab) return;

    dom.mealFilterTabs.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    activeFilter = tab.dataset.filter;
    renderFoodLog();
  }

  function autoSelectMealType() {
    const hour = new Date().getHours();
    let mealType = 'snack';
    if (hour >= 5 && hour < 11) mealType = 'breakfast';
    else if (hour >= 11 && hour < 15) mealType = 'lunch';
    else if (hour >= 17 && hour < 22) mealType = 'dinner';
    dom.selectMealType.value = mealType;
  }

  // ---- Initialization ----
  function bindEvents() {
    dom.formAddEntry.addEventListener('submit', handleFormSubmit);
    dom.btnSettings.addEventListener('click', openSettingsModal);
    dom.btnCloseSettings.addEventListener('click', closeSettingsModal);
    dom.btnSaveSettings.addEventListener('click', handleSaveSettings);
    dom.btnClearAll.addEventListener('click', clearAllData);
    dom.mealFilterTabs.addEventListener('click', handleFilterClick);

    // Close modal on overlay click
    dom.settingsModal.addEventListener('click', (e) => {
      if (e.target === dom.settingsModal) closeSettingsModal();
    });

    // Close modal on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dom.settingsModal.classList.contains('active')) {
        closeSettingsModal();
      }
    });
  }

  function init() {
    cacheDom();
    loadSettings();
    loadEntries();
    bindEvents();
    autoSelectMealType();
    renderAll();
  }

  // Wait for DOM
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
