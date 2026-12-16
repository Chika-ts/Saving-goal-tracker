const goalForm = document.querySelector('#goal-form');
const goalsList = document.querySelector('#goals-list');
const emptyState = document.querySelector('#empty-state');
const summaryGoalCount = document.querySelector('#summary-goal-count');
const summaryTotalSaved = document.querySelector('#summary-total-saved');
const summaryTotalTarget = document.querySelector('#summary-total-target');

let goals = [];
let nextGoalId = 1;

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2
});

function setError(input, errorElement, message) {
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
  errorElement.textContent = message;
}

function escapeHtml(value) {
  const element = document.createElement('div');
  element.textContent = value;
  return element.innerHTML;
}

function getDeadlineStatus(deadline) {
  if (!deadline) return '';

  const [year, month, day] = deadline.split('-').map(Number);
  const deadlineDate = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((deadlineDate - today) / 86400000);

  if (days < 0) return `<p class="deadline-status overdue">Overdue by ${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'}</p>`;
  if (days === 0) return '<p class="deadline-status due-soon">Due today</p>';
  return `<p class="deadline-status${days <= 7 ? ' due-soon' : ''}">${days} ${days === 1 ? 'day' : 'days'} remaining</p>`;
}

function renderSummary() {
  const totalSaved = goals.reduce((total, goal) => total + goal.saved, 0);
  const totalTarget = goals.reduce((total, goal) => total + goal.target, 0);

  summaryGoalCount.textContent = goals.length;
  summaryTotalSaved.textContent = currency.format(totalSaved);
  summaryTotalTarget.textContent = currency.format(totalTarget);
}

function renderGoals() {
  // Keep the summary in sync whenever the goal list changes.
  renderSummary();
  emptyState.hidden = goals.length > 0;
  goalsList.innerHTML = goals.map((goal) => {
    const percentage = (goal.saved / goal.target) * 100;
    const barPercentage = Math.min(percentage, 100);
    const remaining = Math.max(goal.target - goal.saved, 0);

    return `
      <article class="card progress-card" data-goal-id="${goal.id}">
        <div class="goal-header">
          <div>
            <p class="goal-label">Savings goal</p>
            <h3>${escapeHtml(goal.name)}</h3>
            ${getDeadlineStatus(goal.deadline)}
          </div>
          <button class="delete-button" type="button" data-action="delete" aria-label="Delete ${escapeHtml(goal.name)}">Delete</button>
        </div>
        <div class="progress-copy">
          <strong>${Math.round(percentage)}%</strong>
          <span>${remaining > 0 ? `${currency.format(remaining)} left to save` : 'Goal reached'}</span>
        </div>
        <div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(barPercentage)}" aria-label="${escapeHtml(goal.name)} savings progress">
          <div class="progress-fill" style="width: ${barPercentage}%"></div>
        </div>
        <div class="amounts">
          <span>${currency.format(goal.saved)} saved</span>
          <span>${currency.format(goal.target)} goal</span>
        </div>
        <form class="savings-form" novalidate>
          <div class="field">
            <label for="saved-amount-${goal.id}">Current amount saved</label>
            <div class="money-input">
              <span aria-hidden="true">$</span>
              <input id="saved-amount-${goal.id}" name="savedAmount" type="number" min="0" step="0.01" value="${goal.saved}" inputmode="decimal">
            </div>
            <p class="hint">Enter your current total, not a contribution.</p>
            <p class="error"></p>
          </div>
          <button type="submit">Update progress <span aria-hidden="true">↗</span></button>
        </form>
      </article>`;
  }).join('');
}

goalForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const nameInput = document.querySelector('#goal-name');
  const targetInput = document.querySelector('#target-amount');
  const deadlineInput = document.querySelector('#goal-deadline');
  const name = nameInput.value.trim();
  const target = Number(targetInput.value);
  const deadline = deadlineInput.value;
  const nameMessage = name ? '' : 'Enter a name for your goal.';
  const targetMessage = targetInput.value === '' || !Number.isFinite(target) || target <= 0
    ? 'Enter a target amount greater than zero.'
    : '';

  setError(nameInput, document.querySelector('#name-error'), nameMessage);
  setError(targetInput, document.querySelector('#target-error'), targetMessage);
  if (nameMessage || targetMessage) return;

  goals.push({ id: nextGoalId++, name, target, saved: 0, deadline });
  goalForm.reset();
  renderGoals();
  goalsList.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

goalsList.addEventListener('submit', (event) => {
  if (!event.target.matches('.savings-form')) return;
  event.preventDefault();
  const card = event.target.closest('[data-goal-id]');
  const goal = goals.find((item) => item.id === Number(card.dataset.goalId));
  const savedInput = event.target.elements.savedAmount;
  const errorElement = event.target.querySelector('.error');
  const saved = Number(savedInput.value);
  const savedMessage = savedInput.value === '' || !Number.isFinite(saved) || saved < 0
    ? 'Enter a saved amount of zero or more.'
    : '';

  setError(savedInput, errorElement, savedMessage);
  if (savedMessage) return;

  goal.saved = saved;
  renderGoals();
});

goalsList.addEventListener('click', (event) => {
  const deleteButton = event.target.closest('[data-action="delete"]');
  if (!deleteButton) return;

  const card = deleteButton.closest('[data-goal-id]');
  goals = goals.filter((goal) => goal.id !== Number(card.dataset.goalId));
  renderGoals();
});

// Display the initial totals, including when no goals exist.
renderSummary();
