// DOM Elements - General
const body = document.body;
const themeToggle = document.getElementById('theme-toggle');

// DOM Elements - Navigation
const navDashboard = document.getElementById('nav-dashboard');
const navSettings = document.getElementById('nav-settings');
const sectionDashboard = document.getElementById('section-dashboard');
const sectionSettings = document.getElementById('section-settings');

// DOM Elements - Add Transaction Modal
const btnAddTransaction = document.getElementById('btn-add-transaction');
const modalAddTransaction = document.getElementById('modal-add-transaction');
const btnCloseModal = document.getElementById('btn-close-modal');
const formAddTransaction = document.getElementById('form-add-transaction');

// DOM Elements - Dashboard Metrics
const valBalance = document.getElementById('val-balance');
const valIncome = document.getElementById('val-income');
const valExpense = document.getElementById('val-expense');
const valTransactions = document.getElementById('val-transactions');

// DOM Elements - Settings
const btnSaveSettings = document.getElementById('btn-save-settings');
const inputFullname = document.getElementById('input-fullname');
const inputCurrency = document.getElementById('input-currency');
const displayUsername = document.getElementById('display-username');

// Auth Flow
const btnLogout = document.getElementById('btn-logout');

// Initial State
let transactions = JSON.parse(localStorage.getItem('fintrack_transactions')) || [];
let currentCurrency = localStorage.getItem('fintrack_currency') || '$';
let currentUser = localStorage.getItem('fintrack_user') || 'uivgfgp';
let isDarkMode = localStorage.getItem('fintrack_theme') === 'dark';

// Chart Instance
let cashFlowChart = null;

// Initialize Application
function initApp() {
    // Check if on login page or dashboard
    if (document.getElementById('login-card')) {
        initAuth();
        return;
    }

    // Apply theme
    applyTheme(isDarkMode);
    if(themeToggle) themeToggle.checked = isDarkMode;

    // Load Settings
    if(inputFullname) inputFullname.value = currentUser;
    if(inputCurrency) inputCurrency.value = currentCurrency;
    if(displayUsername) displayUsername.textContent = currentUser;

    // Event Listeners
    setupEventListeners();

    // Render Data
    updateDashboard();
}

function setupEventListeners() {
    // Navigation
    if(navDashboard) {
        navDashboard.addEventListener('click', () => switchSection('dashboard'));
        navSettings.addEventListener('click', () => switchSection('settings'));
    }

    // Theme Toggle
    if(themeToggle) {
        themeToggle.addEventListener('change', (e) => {
            isDarkMode = e.target.checked;
            applyTheme(isDarkMode);
            localStorage.setItem('fintrack_theme', isDarkMode ? 'dark' : 'light');
        });
    }

    // Add Transaction Modal
    if(btnAddTransaction) {
        btnAddTransaction.addEventListener('click', () => modalAddTransaction.classList.add('active'));
        btnCloseModal.addEventListener('click', () => modalAddTransaction.classList.remove('active'));
        // Close modal on outside click
        modalAddTransaction.addEventListener('click', (e) => {
            if(e.target === modalAddTransaction) modalAddTransaction.classList.remove('active');
        });
    }

    // Form Submit
    if(formAddTransaction) {
        formAddTransaction.addEventListener('submit', (e) => {
            e.preventDefault();
            const type = document.getElementById('tx-type').value;
            const desc = document.getElementById('tx-desc').value;
            const amount = parseFloat(document.getElementById('tx-amount').value);
            const date = document.getElementById('tx-date').value;
            const category = document.getElementById('tx-category').value;

            const transaction = {
                id: Date.now(),
                type,
                description: desc,
                amount,
                date,
                category
            };

            transactions.push(transaction);
            localStorage.setItem('fintrack_transactions', JSON.stringify(transactions));
            
            formAddTransaction.reset();
            modalAddTransaction.classList.remove('active');
            updateDashboard();
        });
    }

    // Reset Data
    const btnResetData = document.getElementById('btn-reset-data');
    if(btnResetData) {
        btnResetData.addEventListener('click', () => {
            if(confirm('Are you sure you want to reset all data? This cannot be undone.')) {
                transactions = [];
                localStorage.setItem('fintrack_transactions', JSON.stringify(transactions));
                updateDashboard();
            }
        });
    }

    // Save Settings
    if(btnSaveSettings) {
        btnSaveSettings.addEventListener('click', () => {
            currentUser = inputFullname.value;
            currentCurrency = inputCurrency.value;
            
            localStorage.setItem('fintrack_user', currentUser);
            localStorage.setItem('fintrack_currency', currentCurrency);
            
            displayUsername.textContent = currentUser;
            updateDashboard(); // Update currency symbols
            
            alert('Settings saved successfully!');
        });
    }

    // Logout
    if(btnLogout) {
        btnLogout.addEventListener('click', () => {
            window.location.href = 'login.html';
        });
    }
}

// Switch Navigation Sections
function switchSection(section) {
    navDashboard.classList.remove('active');
    navSettings.classList.remove('active');
    sectionDashboard.classList.remove('active');
    sectionSettings.classList.remove('active');

    if (section === 'dashboard') {
        navDashboard.classList.add('active');
        sectionDashboard.classList.add('active');
    } else {
        navSettings.classList.add('active');
        sectionSettings.classList.add('active');
    }
}

// Apply Dark/Light Theme
function applyTheme(isDark) {
    if (isDark) {
        body.classList.add('dark-mode');
        body.classList.remove('light-mode');
    } else {
        body.classList.remove('dark-mode');
        body.classList.add('light-mode');
    }
    
    // Update chart colors if it exists
    if(cashFlowChart) {
        updateChartColors();
    }
}

function formatCurrency(amount) {
    return `${currentCurrency}${amount.toFixed(2)}`;
}

// Update Dashboard Data and Chart
function updateDashboard() {
    let income = 0;
    let expense = 0;

    transactions.forEach(t => {
        if (t.type === 'Income') income += t.amount;
        else if (t.type === 'Expense') expense += t.amount;
    });

    const balance = income - expense;

    if(valBalance) valBalance.textContent = formatCurrency(balance);
    if(valIncome) valIncome.textContent = formatCurrency(income);
    if(valExpense) valExpense.textContent = formatCurrency(expense);
    if(valTransactions) valTransactions.textContent = transactions.length;

    updateChart();
}

// Render Chart.js
function updateChart() {
    const ctx = document.getElementById('cashFlowChart');
    if(!ctx) return;

    // Group transactions by month (simplified for UI)
    const incomeData = [0, 0, 0, 0, 0, 0, 0];
    const expenseData = [0, 0, 0, 0, 0, 0, 0];
    const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];

    // In a real app, you would parse dates to group properly. 
    // For demo purposes, we will just add totals.
    let totalIncome = 0;
    let totalExpense = 0;
    transactions.forEach(t => {
        if (t.type === 'Income') totalIncome += t.amount;
        else totalExpense += t.amount;
    });

    // Mock distribution over months
    if(transactions.length > 0) {
        incomeData[6] = totalIncome;
        expenseData[6] = totalExpense;
    }

    const textColor = isDarkMode ? '#9ca3af' : '#4b5563';
    const gridColor = isDarkMode ? '#374151' : '#e5e7eb';

    if (cashFlowChart) {
        cashFlowChart.destroy();
    }

    cashFlowChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Income',
                    data: incomeData,
                    backgroundColor: '#22c55e',
                    borderRadius: 4
                },
                {
                    label: 'Expenses',
                    data: expenseData,
                    backgroundColor: '#ef4444',
                    borderRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: textColor }
                }
            },
            scales: {
                y: {
                    grid: { color: gridColor },
                    ticks: { color: textColor }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: textColor }
                }
            }
        }
    });
}

function updateChartColors() {
    const textColor = isDarkMode ? '#9ca3af' : '#4b5563';
    const gridColor = isDarkMode ? '#374151' : '#e5e7eb';
    
    cashFlowChart.options.plugins.legend.labels.color = textColor;
    cashFlowChart.options.scales.x.ticks.color = textColor;
    cashFlowChart.options.scales.y.ticks.color = textColor;
    cashFlowChart.options.scales.y.grid.color = gridColor;
    cashFlowChart.update();
}

// Authentication Flow (Login Page)
function initAuth() {
    const loginCard = document.getElementById('login-card');
    const registerCard = document.getElementById('register-card');
    const linkRegister = document.getElementById('link-register');
    const linkLogin = document.getElementById('link-login');
    const formLogin = document.getElementById('form-login');
    const formRegister = document.getElementById('form-register');

    if(linkRegister) {
        linkRegister.addEventListener('click', (e) => {
            e.preventDefault();
            loginCard.classList.add('hidden');
            registerCard.classList.remove('hidden');
        });
    }

    if(linkLogin) {
        linkLogin.addEventListener('click', (e) => {
            e.preventDefault();
            registerCard.classList.add('hidden');
            loginCard.classList.remove('hidden');
        });
    }

    if(formLogin) {
        formLogin.addEventListener('submit', (e) => {
            e.preventDefault();
            localStorage.setItem('fintrack_user', document.getElementById('login-username').value);
            window.location.href = 'index.html';
        });
    }

    if(formRegister) {
        formRegister.addEventListener('submit', (e) => {
            e.preventDefault();
            localStorage.setItem('fintrack_user', document.getElementById('reg-username').value);
            window.location.href = 'index.html';
        });
    }
}

// Helper to hide elements
document.addEventListener('DOMContentLoaded', () => {
    // Add custom hidden class style dynamically if not in CSS
    const style = document.createElement('style');
    style.innerHTML = `
        .hidden { display: none !important; }
    `;
    document.head.appendChild(style);
    
    initApp();
});
