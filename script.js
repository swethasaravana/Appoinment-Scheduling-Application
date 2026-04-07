// ===== APPLICATION STATE =====
let appointments = [];
let currentDate = new Date();
let editingAppointmentId = null;
let sidebarCollapsed = localStorage.getItem('sidebarCollapsed') === 'true';

// ===== DOM ELEMENTS (Declared but not initialized yet) =====
let modal;
let appointmentForm;
let openBtn;
let closeBtn;
let cancelBtn;
let saveBtn;
let calendarBody;
let monthYearDisplay;
let prevMonthBtn;
let nextMonthBtn;
let todayBtn;
let patientSearchInput;
let doctorSearchInput;
let dateFromInput;
let dateToInput;
let filterBtn;
let appointmentsTableBody;
let calendarPage;
let dashboardPage;
let pageTitle;
let menuItems;
let sidebar;
let sidebarToggle;

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    // Initialize DOM elements
    modal = document.getElementById('modal');
    appointmentForm = document.getElementById('appointmentForm');
    openBtn = document.getElementById('bookBtn');
    closeBtn = document.getElementById('closeModal');
    cancelBtn = document.getElementById('cancelBtn');
    saveBtn = document.getElementById('saveBtn');
    calendarBody = document.getElementById('calendarBody');
    monthYearDisplay = document.getElementById('monthYear');
    prevMonthBtn = document.getElementById('prevMonth');
    nextMonthBtn = document.getElementById('nextMonth');
    todayBtn = document.getElementById('todayBtn');
    patientSearchInput = document.getElementById('patientSearch');
    doctorSearchInput = document.getElementById('doctorSearch');
    dateFromInput = document.getElementById('dateFrom');
    dateToInput = document.getElementById('dateTo');
    filterBtn = document.getElementById('filterBtn');
    appointmentsTableBody = document.getElementById('appointmentsTableBody');
    calendarPage = document.getElementById('calendarPage');
    dashboardPage = document.getElementById('dashboardPage');
    pageTitle = document.getElementById('pageTitle');
    menuItems = document.querySelectorAll('.menu-item');
    sidebar = document.getElementById('sidebar');
    sidebarToggle = document.getElementById('sidebarToggle');

    // Initialize sidebar state
    if (sidebarCollapsed) {
        sidebar.classList.add('collapsed');
    }

    // Initialize application
    loadAppointments();
    initializeEventListeners();
    renderCalendar();
    renderDashboard();
});

// ===== EVENT LISTENERS =====
function initializeEventListeners() {
    // Sidebar toggle
    const sidebarToggleIcon = document.getElementById('sidebarToggleIcon');

    const updateSidebarToggleIcon = () => {
        if (sidebar.classList.contains('collapsed')) {
            sidebarToggleIcon.textContent = '>>';
        } else {
            sidebarToggleIcon.textContent = '<<';
        }
    };

    if (sidebarCollapsed) {
        sidebar.classList.add('collapsed');
    }
    updateSidebarToggleIcon();

    sidebarToggle.addEventListener('click', () => {
        sidebar.classList.toggle('collapsed');
        sidebarCollapsed = sidebar.classList.contains('collapsed');
        localStorage.setItem('sidebarCollapsed', sidebarCollapsed);
        updateSidebarToggleIcon();
    });

    // Modal opening/closing
    openBtn.addEventListener('click', () => openModal());
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);

    // Form submission
    if (appointmentForm) {
        appointmentForm.addEventListener('submit', handleSaveAppointment);
    }

    // Calendar navigation
    prevMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar(getFilteredAppointments());
    });

    nextMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar(getFilteredAppointments());
    });

    todayBtn.addEventListener('click', () => {
        currentDate = new Date();
        renderCalendar(getFilteredAppointments());
    });

    // Dashboard filters
    const applyFilters = (event) => {
        if (event && typeof event.preventDefault === 'function') {
            event.preventDefault();
        }
        const filteredAppointments = getFilteredAppointments();
        renderDashboard(filteredAppointments);
        renderCalendar(filteredAppointments);
    };

    filterBtn.addEventListener('click', applyFilters);
    patientSearchInput.addEventListener('input', applyFilters);
    doctorSearchInput.addEventListener('input', applyFilters);
    dateFromInput.addEventListener('change', applyFilters);
    dateToInput.addEventListener('change', applyFilters);

    // Page navigation
    menuItems.forEach(item => {
        item.addEventListener('click', (e) => {
            const page = e.currentTarget.getAttribute('data-page');
            navigateToPage(page);
        });
    });

    // Close modal on background click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });
}

// ===== MODAL FUNCTIONS =====
function openModal(appointmentId = null) {
    // Handle case where event object is passed instead of ID
    if (appointmentId && typeof appointmentId === 'object' && appointmentId.type === 'click') {
        appointmentId = null;
    }
    
    editingAppointmentId = appointmentId;
    
    if (appointmentId !== null) {
        const appointment = appointments.find(a => a.id === appointmentId);
        if (appointment) {
            document.getElementById('patient').value = appointment.patient;
            document.getElementById('doctor').value = appointment.doctor;
            document.getElementById('hospital').value = appointment.hospital;
            document.getElementById('specialty').value = appointment.specialty;
            document.getElementById('date').value = appointment.date;
            document.getElementById('time').value = appointment.time;
            document.getElementById('reason').value = appointment.reason || '';
        }
    } else {
        appointmentForm.reset();
    }

    modal.classList.add('active');
}

function closeModal() {
    modal.classList.remove('active');
    appointmentForm.reset();
    editingAppointmentId = null;
}

// ===== APPOINTMENT CRUD =====
function handleSaveAppointment(e) {
    e.preventDefault();

    const patient = document.getElementById('patient').value.trim();
    const doctor = document.getElementById('doctor').value.trim();
    const hospital = document.getElementById('hospital').value.trim();
    const specialty = document.getElementById('specialty').value.trim();
    const date = document.getElementById('date').value;
    const time = document.getElementById('time').value;
    const reason = document.getElementById('reason').value.trim();

    // Validation
    if (!patient || !doctor || !hospital || !specialty || !date || !time) {
        alert('Please fill all required fields');
        return;
    }

    // Check for duplicate appointment: Same doctor + same hospital + same date/time
    // This prevents double-booking same doctor at same hospital at same time
    const isDuplicate = appointments.some(a => 
        a.doctor.toLowerCase() === doctor.toLowerCase() && 
        a.hospital.toLowerCase() === hospital.toLowerCase() && 
        a.date === date && 
        a.time === time && 
        a.id !== editingAppointmentId
    );

    if (isDuplicate) {
        alert('This doctor at this hospital already has an appointment at this date and time');
        return;
    }

    if (editingAppointmentId !== null) {
        // Update existing appointment
        const index = appointments.findIndex(a => a.id === editingAppointmentId);
        if (index > -1) {
            appointments[index] = {
                id: editingAppointmentId,
                patient,
                doctor,
                hospital,
                specialty,
                date,
                time,
                reason
            };
        }
    } else {
        // Create new appointment
        const appointmentId = generateId();
        const newAppointment = {
            id: appointmentId,
            patient,
            doctor,
            hospital,
            specialty,
            date,
            time,
            reason
        };
        appointments.push(newAppointment);
    }

    saveAppointments();
    closeModal();
    const filteredAppointments = getFilteredAppointments();
    renderCalendar(filteredAppointments);
    renderDashboard(filteredAppointments);
}

function deleteAppointment(appointmentId) {
    if (confirm('Are you sure you want to delete this appointment?')) {
        appointments = appointments.filter(a => a.id !== appointmentId);
        saveAppointments();
        const filteredAppointments = getFilteredAppointments();
        renderCalendar(filteredAppointments);
        renderDashboard(filteredAppointments);
    }
}

// ===== CALENDAR RENDERING =====
function getFilteredAppointments() {
    let filteredAppointments = [...appointments];

    const patientSearch = patientSearchInput.value.toLowerCase().trim();
    if (patientSearch) {
        filteredAppointments = filteredAppointments.filter(a =>
            a.patient.toLowerCase().includes(patientSearch)
        );
    }

    const doctorSearch = doctorSearchInput.value.toLowerCase().trim();
    if (doctorSearch) {
        filteredAppointments = filteredAppointments.filter(a =>
            a.doctor.toLowerCase().includes(doctorSearch)
        );
    }

    const dateFromValue = dateFromInput.value;
    if (dateFromValue) {
        filteredAppointments = filteredAppointments.filter(a =>
            a.date >= dateFromValue
        );
    }

    const dateToValue = dateToInput.value;
    if (dateToValue) {
        filteredAppointments = filteredAppointments.filter(a =>
            a.date <= dateToValue
        );
    }

    return filteredAppointments;
}

function renderCalendar(filteredAppointments = null) {
    const appointmentsToDisplay = filteredAppointments || appointments;
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    // Update month/year display
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    monthYearDisplay.textContent = `${monthNames[month]} ${year}`;

    // Get first day of month and number of days
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    calendarBody.innerHTML = '';

    // Previous month's days
    for (let i = firstDay - 1; i >= 0; i--) {
        const dayDiv = createDayElement(daysInPrevMonth - i, 'other-month');
        calendarBody.appendChild(dayDiv);
    }

    // Current month's days
    for (let day = 1; day <= daysInMonth; day++) {
        const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayDiv = createDayElement(day, isToday(dateString) ? 'today' : '');
        
        // Add appointments for this day
        const dayAppointments = appointmentsToDisplay.filter(a => a.date === dateString);
        dayAppointments.forEach(appt => {
            const appointmentEl = document.createElement('div');
            appointmentEl.className = 'appointment';
            appointmentEl.innerHTML = `
                <span class="appointment-text">${appt.patient} (${appt.time})</span>
                <button class="appointment-edit-btn" onclick="event.stopPropagation(); openModal('${appt.id}')" title="Edit appointment">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M3 17.25V21H6.75L17.81 9.94L14.06 6.19L3 17.25Z" fill="currentColor"/>
                        <path d="M20.71 7.04C20.85 6.9 20.85 6.66 20.71 6.52L18.48 4.29C18.34 4.15 18.1 4.15 17.96 4.29L16.13 6.12L19.88 9.87L20.71 7.04Z" fill="currentColor"/>
                    </svg>
                </button>
            `;
            appointmentEl.style.cursor = 'pointer';
            appointmentEl.addEventListener('click', () => openModal(appt.id));
            dayDiv.querySelector('.day-appointments').appendChild(appointmentEl);
        });

        calendarBody.appendChild(dayDiv);
    }

    // Next month's days
    const totalCells = calendarBody.children.length;
    const remainingCells = 42 - totalCells; // 6 rows * 7 days
    for (let day = 1; day <= remainingCells; day++) {
        const dayDiv = createDayElement(day, 'other-month');
        calendarBody.appendChild(dayDiv);
    }
}

function createDayElement(day, className = '') {
    const dayDiv = document.createElement('div');
    dayDiv.className = `day ${className}`;
    
    const dayNumber = document.createElement('div');
    dayNumber.className = 'day-number';
    dayNumber.textContent = day;

    const appointmentsContainer = document.createElement('div');
    appointmentsContainer.className = 'day-appointments';

    dayDiv.appendChild(dayNumber);
    dayDiv.appendChild(appointmentsContainer);

    return dayDiv;
}

function isToday(dateString) {
    const today = new Date();
    const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    return dateString === todayString;
}

// ===== DASHBOARD RENDERING =====
function renderDashboard(filteredAppointments = null) {
    const appointmentsToRender = filteredAppointments || getFilteredAppointments();

    // Sort by date and time
    appointmentsToRender.sort((a, b) => {
        const dateA = new Date(`${a.date}T${a.time}`);
        const dateB = new Date(`${b.date}T${b.time}`);
        return dateA - dateB;
    });

    // Render table
    appointmentsTableBody.innerHTML = '';

    if (appointmentsToRender.length === 0) {
        const row = document.createElement('tr');
        row.className = 'empty-row';
        row.innerHTML = '<td colspan="8" style="text-align: center; padding: 20px;">No appointments found</td>';
        appointmentsTableBody.appendChild(row);
        return;
    }

    appointmentsToRender.forEach(appt => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${appt.patient}</td>
            <td>${appt.doctor}</td>
            <td>${appt.hospital}</td>
            <td>${appt.specialty}</td>
            <td>${formatDate(appt.date)}</td>
            <td>${appt.time}</td>
            <td>${appt.reason || '-'}</td>
            <td>
                <div class="action-btns">
                    <button class="btn-icon btn-edit" onclick="openModalForEdit('${appt.id}')" title="Edit">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M3 17.25V21H6.75L17.81 9.94L14.06 6.19L3 17.25Z" fill="currentColor"/>
                            <path d="M20.71 7.04C20.85 6.9 20.85 6.66 20.71 6.52L18.48 4.29C18.34 4.15 18.1 4.15 17.96 4.29L16.13 6.12L19.88 9.87L20.71 7.04Z" fill="currentColor"/>
                        </svg>
                    </button>
                    <button class="btn-icon btn-delete" onclick="deleteAppointment('${appt.id}')" title="Delete">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M6 19C6 20.1 6.9 21 8 21H16C17.1 21 18 20.1 18 19V7H6V19ZM8 9H16V19H8V9Z" fill="currentColor"/>
                            <path d="M15.5 4L14.5 3H9.5L8.5 4H5V6H19V4H15.5Z" fill="currentColor"/>
                        </svg>
                    </button>
                </div>
            </td>
        `;
        appointmentsTableBody.appendChild(row);
    });
}

function openModalForEdit(appointmentId) {
    openModal(appointmentId);
}

// ===== PAGE NAVIGATION =====
function navigateToPage(page) {
    // Update active menu item
    menuItems.forEach(item => item.classList.remove('active'));
    document.querySelector(`[data-page="${page}"]`).classList.add('active');

    // Update page display
    if (page === 'calendar') {
        calendarPage.classList.add('active');
        dashboardPage.classList.remove('active');
        pageTitle.textContent = 'Calendar';
    } else if (page === 'dashboard') {
        calendarPage.classList.remove('active');
        dashboardPage.classList.add('active');
        pageTitle.textContent = 'Dashboard';
    }
}

// ===== STORAGE FUNCTIONS =====
function loadAppointments() {
    const stored = localStorage.getItem('appointments');
    appointments = stored ? JSON.parse(stored) : [];
}

function saveAppointments() {
    localStorage.setItem('appointments', JSON.stringify(appointments));
}

// ===== UTILITY FUNCTIONS =====
function generateId() {
    return `appt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function formatDate(dateString) {
    const date = new Date(dateString + 'T00:00:00');
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}