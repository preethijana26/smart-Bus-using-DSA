const ADMIN_CREDENTIALS = {
    username: "admin",
    password: "admin@123"
};

const state = {
    currentUser: null,
    adminLoggedIn: false,
    selectedBus: null,
    selectedDate: "",
    selectedSeats: [],
    bookingDraft: null,
    trackingTimer: null,
    busSearchFilter: "",
    busSortOrder: "",
    homeRouteSearch: null,
    pendingHomeSearch: null,
    phase3ReturnPage: "userLogin",
    phase4ReturnPage: "userLogin",
    phase4GreedySelection: null,
    pendingPhase4Booking: false,
    phase4PreferencesDirty: false
};

const busCatalog = [
    {
        id: 105,
        name: "SmartBus Express",
        from: "Bengaluru",
        to: "Mysuru",
        departure: "07:00 AM",
        arrival: "10:00 AM",
        type: "AC Seater",
        price: 450
    },
    {
        id: 101,
        name: "SmartBus Premium",
        from: "Bengaluru",
        to: "Chennai",
        departure: "09:30 PM",
        arrival: "06:00 AM",
        type: "AC Sleeper",
        price: 850
    },
    {
        id: 120,
        name: "SmartBus Travels",
        from: "Bengaluru",
        to: "Hyderabad",
        departure: "08:00 PM",
        arrival: "07:00 AM",
        type: "Non-AC Seater",
        price: 700
    }
];
const routeMapData = {
    Bengaluru:  { x: 250, y: 220 },
    Mysuru:     { x: 150, y: 100 },
    Chennai:    { x: 450, y: 100 },
    Hyderabad:  { x: 500, y: 250 },
    Mangalore:  { x: 100, y: 300 },
    Puducherry: { x: 550, y: 350 }
};


const busGraph = new BusGraph();
const waitingQueue = new WaitingQueue();
const bookingHistory = new HistoryStack();
const reservationList = new ReservationLinkedList();
const busTree = new BusBST();

function initializeProject() {
    busCatalog.forEach((bus) => busTree.insert(bus));
    buildBusNetwork();
    populateJourneyCities();
    populateHomepageRoutes();
    setHomepageDateRange();
    generateDateOptions();
    renderBusCards(busCatalog);
    updateHeaderProfile();
    document.getElementById("homeSearchForm")?.addEventListener("submit", (event) => {
        event.preventDefault();
        searchHomeBuses();
    });
    document.getElementById("homeFromCity")?.addEventListener("change", (event) => {
        populateHomeDestinations(event.target.value);
    });
    document.getElementById("busSearchForm")?.addEventListener("submit", (event) => {
        event.preventDefault();
        searchBusFromUI();
    });
    document.getElementById("busSortOrder")?.addEventListener("change", (event) => {
        applyBusSort(event.target.value);
    });
    document.getElementById("requestedSeatCount")?.addEventListener("input", () => {
        clearGreedySeatAllocation(false);
        updateSeatSelectionUI();
        const status = document.getElementById("seatStatus");
        status.textContent = "Seat quantity changed. Select seats again or request a new suggestion.";
        status.className = "phase3-status";
    });
    document.getElementById("busSearchId")?.addEventListener("input", (event) => {
        if (!event.target.value.trim()) {
            state.busSearchFilter = "";
            renderBusCards(getDisplayedBuses());
            setPhase3Status("Search by Bus ID or sort the bus list below.");
        }
    });
    document.querySelectorAll("[data-phase3-demo]").forEach((button) => {
        button.addEventListener("click", () => runPhase3Demonstration(button.dataset.phase3Demo));
    });
    document.querySelectorAll(".seat").forEach((button) => {
        button.dataset.initiallyBooked = String(button.classList.contains("booked"));
        button.setAttribute("aria-pressed", "false");
    });
    initializePhase4Controls();
    document.getElementById("phase4Preferences")?.addEventListener("input", () => {
        state.phase4PreferencesDirty = true;
    });
    document.querySelectorAll('input[name="paymentMethod"]').forEach((input) => {
        input.addEventListener("change", updatePaymentMethodFields);
    });
    document.getElementById("cardNumber")?.addEventListener("input", formatDemoCardNumber);
    document.getElementById("cardExpiry")?.addEventListener("input", formatDemoCardExpiry);
    document.getElementById("cardCvv")?.addEventListener("input", (event) => {
        event.target.value = event.target.value.replace(/\D/g, "").slice(0, 4);
    });
    updatePaymentMethodFields();
    renderSeatAvailability();
    updateSeatSelectionUI();
    renderRouteMap([]);
    showPage("welcome");
    if (document.getElementById("journeyStart")) {
        document.getElementById("journeyStart").addEventListener("change", renderRouteMapFromSelection);
        document.getElementById("journeyDestination").addEventListener("change", renderRouteMapFromSelection);
    }
}

function buildBusNetwork() {
    const routes = [
        ["Bengaluru", "Mysuru", 145],
        ["Bengaluru", "Chennai", 350],
        ["Bengaluru", "Hyderabad", 570],
        ["Mysuru", "Mangalore", 255],
        ["Chennai", "Puducherry", 150]
    ];

    routes.forEach(([cityA, cityB, distance]) => {
        busGraph.addRoute(cityA, cityB, distance);
    });
}
function populateJourneyCities() {
    const startSelect = document.getElementById("journeyStart");
    const destinationSelect = document.getElementById("journeyDestination");

    if (!startSelect || !destinationSelect) {
        return;
    }

    const cities = Object.keys(routeMapData);
    startSelect.innerHTML = '<option value="">Choose starting city</option>' + cities.map(city => `<option value="${city}">${city}</option>`).join("");
    destinationSelect.innerHTML = '<option value="">Choose destination</option>' + cities.map(city => `<option value="${city}">${city}</option>`).join("");
}

function getLocalDateString(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function setHomepageDateRange() {
    const dateInput = document.getElementById("homeJourneyDate");
    if (!dateInput) {
        return;
    }

    const today = new Date();
    const lastSupportedDate = new Date(today);
    lastSupportedDate.setDate(today.getDate() + 5);
    dateInput.min = getLocalDateString(today);
    dateInput.max = getLocalDateString(lastSupportedDate);
    dateInput.value = dateInput.min;
}

function populateHomeDestinations(fromCity, selectedDestination = "") {
    const destinationSelect = document.getElementById("homeToCity");
    if (!destinationSelect) {
        return;
    }

    const destinations = [...new Set(
        busCatalog
            .filter((bus) => !fromCity || bus.from === fromCity)
            .map((bus) => bus.to)
    )];
    destinationSelect.innerHTML =
        '<option value="">Select destination</option>' +
        destinations.map((city) => `<option value="${city}">${city}</option>`).join("");
    if (destinations.includes(selectedDestination)) {
        destinationSelect.value = selectedDestination;
    }
}

function populateHomepageRoutes() {
    const origins = [...new Set(busCatalog.map((bus) => bus.from))];
    const originSelect = document.getElementById("homeFromCity");
    if (originSelect) {
        originSelect.innerHTML =
            '<option value="">Select departure city</option>' +
            origins.map((city) => `<option value="${city}">${city}</option>`).join("");
    }
    populateHomeDestinations("");

    const routeList = document.getElementById("popularRouteList");
    if (!routeList) {
        return;
    }

    routeList.innerHTML = busCatalog.map((bus) => `
        <article class="popular-route-card">
            <div class="popular-route-top">
                <span class="route-card-tag">${bus.type}</span>
                <span class="route-card-id">BUS ${bus.id}</span>
            </div>
            <div class="popular-route-path">
                <div><span class="route-point"></span><strong>${bus.from}</strong><small>${bus.departure}</small></div>
                <i aria-hidden="true"></i>
                <div><span class="route-point route-point-end"></span><strong>${bus.to}</strong><small>${bus.arrival}</small></div>
            </div>
            <div class="popular-route-footer">
                <span>From <strong>₹${bus.price}</strong> <small>/ seat</small></span>
                <button type="button" aria-label="Search ${bus.from} to ${bus.to}" onclick="searchPopularRoute('${bus.from}', '${bus.to}')">
                    Search <span aria-hidden="true">→</span>
                </button>
            </div>
        </article>
    `).join("");
}

function setHomeSearchStatus(message, status = "") {
    const output = document.getElementById("homeSearchStatus");
    if (!output) {
        return;
    }
    output.textContent = message;
    output.dataset.status = status;
}

function searchPopularRoute(fromCity, toCity) {
    const fromSelect = document.getElementById("homeFromCity");
    fromSelect.value = fromCity;
    populateHomeDestinations(fromCity, toCity);
    document.getElementById("homeJourneyDate").value = document.getElementById("homeJourneyDate").min;
    searchHomeBuses();
}

function searchHomeBuses() {
    const fromCity = document.getElementById("homeFromCity").value;
    const toCity = document.getElementById("homeToCity").value;
    const date = document.getElementById("homeJourneyDate").value;
    const dateInput = document.getElementById("homeJourneyDate");

    if (!fromCity || !toCity || !date) {
        setHomeSearchStatus("Choose a departure city, destination, and journey date.", "error");
        return;
    }

    if (date < dateInput.min || date > dateInput.max) {
        setHomeSearchStatus("Choose a date in the available booking window.", "error");
        return;
    }

    if (fromCity === toCity) {
        setHomeSearchStatus("Choose different departure and destination cities.", "error");
        return;
    }

    const matchingBuses = busCatalog.filter((bus) => bus.from === fromCity && bus.to === toCity);
    if (!matchingBuses.length) {
        setHomeSearchStatus(`No scheduled SmartBus route is available from ${fromCity} to ${toCity}.`, "error");
        return;
    }

    const routeSearch = { from: fromCity, to: toCity, date };
    if (!state.currentUser) {
        state.pendingHomeSearch = routeSearch;
        const notice = document.getElementById("loginNotice");
        notice.textContent = "Please log in to continue to the buses for your selected route.";
        notice.classList.remove("hidden");
        showPage("userLogin");
        return;
    }

    setHomeSearchStatus(`${matchingBuses.length} scheduled bus${matchingBuses.length === 1 ? "" : "es"} found.`, "success");
    startReservation(routeSearch);
}

function showUserLogin(message = "") {
    const notice = document.getElementById("loginNotice");
    notice.textContent = message;
    notice.classList.toggle("hidden", !message);
    showPage("userLogin");
}

function returnHome() {
    state.pendingHomeSearch = null;
    state.pendingPhase4Booking = false;
    showPage("welcome");
}

function updateHeaderProfile() {
    const label = document.getElementById("profileLabel");
    if (label) {
        label.textContent = state.currentUser ? state.currentUser.name : "Login";
    }
    document.getElementById("footerLogoutButton")?.classList.toggle("hidden", !state.currentUser);
}

function openProfile() {
    if (state.currentUser) {
        showHistory();
        return;
    }
    showUserLogin();
}

function openMyBookings() {
    if (!state.currentUser) {
        showUserLogin("Log in to review your booking history.");
        return;
    }
    showHistory();
}

function generateDateOptions() {
    const dateList = document.getElementById("dateList");
    if (!dateList) {
        return;
    }

    const today = new Date();
    const days = [];

    for (let i = 0; i < 6; i++) {
        const nextDate = new Date(today);
        nextDate.setDate(today.getDate() + i);
        days.push(nextDate);
    }

    dateList.innerHTML = days.map((date) => {
        const formatted = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
        const label = date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
        const isSelected = state.selectedDate === formatted;
        return `<button class="date-btn${isSelected ? " selected" : ""}" type="button" aria-pressed="${isSelected}" data-date="${formatted}" onclick="selectDate(this, '${formatted}')">${label}</button>`;
    }).join("");
}

function selectDate(button, dateValue) {
    document.querySelectorAll(".date-btn").forEach((item) => {
        item.classList.remove("selected");
        item.setAttribute("aria-pressed", "false");
    });
    button.classList.add("selected");
    button.setAttribute("aria-pressed", "true");
    if (state.selectedDate !== dateValue) {
        clearGreedySeatAllocation(false);
    }
    state.selectedDate = dateValue;
    renderSeatAvailability();
    renderTripSummary();
    updateSeatSelectionUI();
    document.getElementById("seatStatus").textContent = "Date selected. Choose your seats or request a suggestion.";
    document.getElementById("seatStatus").className = "phase3-status";
}

function showPage(pageId) {
    const pages = document.querySelectorAll(".page");
    pages.forEach((page) => page.classList.add("hidden"));

    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.classList.remove("hidden");
        document.querySelector(".app")?.classList.toggle(
            "booking-active",
            ["userLogin", "welcome", "stepBus", "stepSeat", "stepPassenger", "payment", "success"].includes(pageId)
        );
        document.querySelector(".app")?.classList.toggle("homepage-active", pageId === "welcome");
        const activeNav = {
            welcome: "home",
            stepBus: "tickets",
            stepSeat: "tickets",
            stepPassenger: "tickets",
            payment: "tickets",
            success: "tickets",
            journeyPlanner: "tracking",
            history: "bookings"
        }[pageId];
        document.querySelectorAll("[data-site-nav]").forEach((link) => {
            if (link.dataset.siteNav === activeNav) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }
        });
        updateBookingProgress(pageId);
        window.scrollTo(0, 0);
    }
}

function updateBookingProgress(pageId) {
    const stepMap = {
        userLogin: [1, "Login"],
        stepBus: [2, "Choose Your Bus"],
        stepSeat: [3, "Select Seats"],
        stepPassenger: [4, "Passenger Details"],
        payment: [5, "Payment"],
        confirmation: [6, "Booking Confirmation"],
        success: [6, "Booking Confirmation"]
    };
    const progress = document.getElementById("bookingProgress");
    const step = stepMap[pageId];

    if (!progress) {
        return;
    }

    progress.hidden = !step;
    if (!step) {
        return;
    }

    document.getElementById("bookingProgressLabel").textContent = `Step ${step[0]} of 6 · ${step[1]}`;
    document.getElementById("bookingProgressBar").style.width = `${(step[0] / 6) * 100}%`;
    document.querySelectorAll("[data-progress-step]").forEach((item) => {
        const itemStep = Number(item.dataset.progressStep);
        item.classList.toggle("active", itemStep === step[0]);
        item.classList.toggle("completed", itemStep < step[0]);
        if (itemStep === step[0]) {
            item.setAttribute("aria-current", "step");
        } else {
            item.removeAttribute("aria-current");
        }
    });
}

function openPhase3Demo() {
    const currentPage = document.querySelector(".page:not(.hidden)");
    state.phase3ReturnPage = currentPage?.id || "userLogin";
    showPage("phase3Demo");
}

function closePhase3Demo() {
    showPage(state.phase3ReturnPage || "userLogin");
}

function openPhase4Demo() {
    const currentPage = document.querySelector(".page:not(.hidden)");
    state.phase4ReturnPage = currentPage?.id || "userLogin";
    showPage("phase4Demo");
}

function closePhase4Demo() {
    showPage(state.phase4ReturnPage || "userLogin");
}

function initializePhase4Controls() {
    const busSelect = document.getElementById("phase4BusSelect");
    const dateSelect = document.getElementById("phase4DateSelect");
    const sourceSelect = document.getElementById("phase4RouteSource");
    const destinationSelect = document.getElementById("phase4RouteDestination");
    if (!busSelect || !dateSelect || !sourceSelect || !destinationSelect) {
        return;
    }

    busSelect.innerHTML = busCatalog.map((bus) =>
        `<option value="${bus.id}">${bus.name} · ${bus.from} → ${bus.to}</option>`
    ).join("");

    const today = new Date();
    dateSelect.innerHTML = Array.from({ length: 6 }, (_, index) => {
        const date = new Date(today);
        date.setDate(today.getDate() + index);
        const value = getLocalDateString(date);
        const label = date.toLocaleDateString("en-IN", {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric"
        });
        return `<option value="${value}">${label}</option>`;
    }).join("");

    const cities = Object.keys(busGraph.adjacencyList);
    const cityOptions = cities.map((city) => `<option value="${city}">${city}</option>`).join("");
    sourceSelect.innerHTML = `<option value="">Select source</option>${cityOptions}`;
    destinationSelect.innerHTML = `<option value="">Select destination</option>${cityOptions}`;
    sourceSelect.value = "Bengaluru";
    destinationSelect.value = "Mysuru";
    busSelect.value = String(state.selectedBus?.id || busCatalog[0].id);
    if (state.selectedDate && [...dateSelect.options].some((option) => option.value === state.selectedDate)) {
        dateSelect.value = state.selectedDate;
    }

    busSelect.addEventListener("change", updatePhase4Context);
    dateSelect.addEventListener("change", updatePhase4Context);
    document.getElementById("phase4GreedyCount").addEventListener("input", () => {
        state.phase4GreedySelection = null;
        document.getElementById("phase4UseGreedySeats").disabled = true;
        renderPhase4Result(
            "phase4GreedyResult",
            "Seat quantity changed. Run Greedy Seat Allocation again to refresh the suggestion.",
            "idle",
            "Awaiting run"
        );
    });
    updatePhase4Context();
}

function getSeatAvailabilityFor(busId, date) {
    const confirmedReservations = reservationList.getAll();
    const reservedSeats = new Set(
        confirmedReservations
            .filter((booking) => booking.busId === Number(busId) && booking.date === date)
            .flatMap((booking) => booking.seats || (booking.seat ? booking.seat.split(", ") : []))
            .map((seatCode) => seatCode.toUpperCase())
    );

    return Array.from(document.querySelectorAll(".seat")).map((button) => {
        const seatCode = button.textContent.trim().toUpperCase();
        return {
            seatCode,
            available: button.dataset.initiallyBooked !== "true" && !reservedSeats.has(seatCode)
        };
    });
}

function getPhase4Context() {
    const busId = Number(document.getElementById("phase4BusSelect")?.value);
    const date = document.getElementById("phase4DateSelect")?.value || "";
    const bus = busCatalog.find((item) => item.id === busId);
    if (!bus || !date) {
        throw new Error("Choose a bus and travel date.");
    }
    return { bus, date, availability: getSeatAvailabilityFor(bus.id, date) };
}

function makeDefaultPreferenceExample(availability) {
    const availableSeats = availability.filter((seat) => seat.available).map((seat) => seat.seatCode);
    if (!availableSeats.length) {
        return "";
    }

    const sampleSeats = availableSeats.slice(0, Math.min(4, availableSeats.length));
    const firstPassenger = sampleSeats.map((seat, index) =>
        `${seat}=${[5, 3, 1, 2][index]}`
    ).join(", ");
    if (sampleSeats.length === 1) {
        return `P1: ${firstPassenger}`;
    }

    const secondPassenger = sampleSeats.map((seat, index) =>
        `${seat}=${[4, 5, 2, 3][index]}`
    ).join(", ");
    return `P1: ${firstPassenger}; P2: ${secondPassenger}`;
}

function updatePhase4Context() {
    const busSelect = document.getElementById("phase4BusSelect");
    const dateSelect = document.getElementById("phase4DateSelect");
    if (!busSelect || !dateSelect || !busSelect.value || !dateSelect.value) {
        return;
    }

    const bus = busCatalog.find((item) => item.id === Number(busSelect.value));
    if (!bus) {
        return;
    }
    const availability = getSeatAvailabilityFor(bus.id, dateSelect.value);
    const availableSeats = availability.filter((seat) => seat.available).map((seat) => seat.seatCode);
    document.getElementById("phase4RouteSummary").textContent =
        `${bus.from} → ${bus.to} · ${bus.departure}–${bus.arrival} · ${availableSeats.length} of ${availability.length} seats currently available for this demo date.`;
    document.getElementById("phase4AvailableSeats").textContent = availableSeats.length
        ? `Available seats: ${availableSeats.join(", ")}`
        : "No seats are available for this bus and date.";

    if (!state.phase4PreferencesDirty) {
        document.getElementById("phase4Preferences").value =
            makeDefaultPreferenceExample(availability);
    }
    state.phase4GreedySelection = null;
    document.getElementById("phase4UseGreedySeats").disabled = true;
    renderPhase4Result(
        "phase4GreedyResult",
        "Run the allocator to suggest seats for this bus and travel date.",
        "idle",
        "Awaiting run"
    );
    renderPhase4Result(
        "phase4DpResult",
        "Preference scores apply to the selected bus/date; rerun to recalculate availability.",
        "idle",
        "Awaiting run"
    );
}

function renderPhase4Result(resultId, text, status, label) {
    const output = document.getElementById(resultId);
    const card = output?.parentElement;
    const resultLabel = document.getElementById(`${resultId}-label`);
    if (!output || !card || !resultLabel) {
        throw new Error(`Missing Phase 4 result panel: ${resultId}.`);
    }
    output.textContent = text;
    output.dataset.status = status;
    card.dataset.status = status;
    resultLabel.textContent = label;
}

function runPhase4Greedy() {
    try {
        const { bus, date, availability } = getPhase4Context();
        const requestedCount = document.getElementById("phase4GreedyCount").valueAsNumber;
        const result = window.greedySeatAllocation(availability, requestedCount);
        if (!result.fulfilled) {
            state.phase4GreedySelection = null;
            document.getElementById("phase4UseGreedySeats").disabled = true;
            renderPhase4Result(
                "phase4GreedyResult",
                `Not enough available seats for ${bus.name} on ${date}.\nRequested: ${result.requestedCount}\nAvailable: ${result.availableCount}\nNo seats were suggested.`,
                "no-solution",
                "Insufficient availability"
            );
            return;
        }

        state.phase4GreedySelection = {
            busId: bus.id,
            date,
            seats: [...result.selectedSeats]
        };
        document.getElementById("phase4UseGreedySeats").disabled = false;
        renderPhase4Result(
            "phase4GreedyResult",
            `Suggested seats: ${result.selectedSeats.join(", ")}\nRequested: ${result.requestedCount}\nAvailable: ${result.availableCount}\nRule: lowest-numbered available seats first (row, then letter).\nThis deterministic greedy rule does not optimize seating preferences.`,
            "success",
            "Seats suggested"
        );
    } catch (error) {
        state.phase4GreedySelection = null;
        document.getElementById("phase4UseGreedySeats").disabled = true;
        renderPhase4Result("phase4GreedyResult", `Unable to allocate seats: ${error.message}`, "error", "Check input");
    }
}

function usePhase4GreedySeats() {
    const selection = state.phase4GreedySelection;
    if (!selection || !selection.seats.length) {
        return;
    }
    const bus = busCatalog.find((item) => item.id === selection.busId);
    const availability = getSeatAvailabilityFor(selection.busId, selection.date);
    const availableSeats = new Set(
        availability.filter((seat) => seat.available).map((seat) => seat.seatCode)
    );
    if (!bus || !selection.seats.every((seat) => availableSeats.has(seat))) {
        state.phase4GreedySelection = null;
        document.getElementById("phase4UseGreedySeats").disabled = true;
        renderPhase4Result(
            "phase4GreedyResult",
            "The suggested seats are no longer available. Run the allocator again.",
            "no-solution",
            "Availability changed"
        );
        return;
    }
    if (!state.currentUser) {
        state.pendingPhase4Booking = true;
        showUserLogin("Log in to continue with these suggested seats.");
        return;
    }

    state.selectedBus = bus;
    state.selectedDate = selection.date;
    state.selectedSeats = [...selection.seats];
    state.bookingDraft = {
        ...(state.bookingDraft || {}),
        passengerName: state.currentUser.name,
        passengerPhone: state.currentUser.phone,
        bus,
        date: selection.date,
        seats: [...selection.seats],
        seat: selection.seats.join(", ")
    };
    document.getElementById("passengerName").value = state.currentUser.name;
    document.getElementById("passengerPhone").value = state.currentUser.phone;
    document.getElementById("requestedSeatCount").value = String(selection.seats.length);
    goToSeatStep();
    document.getElementById("seatStatus").textContent =
        "Seats suggested in Phase 4 are ready to review. Confirm to continue to passenger details.";
    document.getElementById("seatStatus").className = "phase3-status success";
}

function parseSeatPreferenceRows(input) {
    const rows = input.split(/[;\n]+/).map((row) => row.trim()).filter(Boolean);
    if (rows.length === 0) {
        throw new TypeError("Enter at least one demo passenger preference row.");
    }

    return rows.map((row, rowIndex) => {
        const match = row.match(/^([^:]+):\s*(.*)$/);
        if (!match || !match[1].trim()) {
            throw new TypeError(`Preference row ${rowIndex + 1} must use Passenger: seat=score, seat=score format.`);
        }
        const preferenceText = match[2].trim();
        const preferences = preferenceText
            ? preferenceText.split(",").map((entry) => {
                const preferenceMatch = entry.trim().match(/^([A-Za-z0-9_-]+)\s*=\s*(\d+)$/);
                if (!preferenceMatch) {
                    throw new TypeError("Each seat preference must use seatCode=integerScore.");
                }
                return {
                    seatCode: preferenceMatch[1],
                    score: Number(preferenceMatch[2])
                };
            })
            : [];
        return {
            passengerId: match[1].trim(),
            preferences
        };
    });
}

function runPhase4SeatOptimization() {
    try {
        const { availability } = getPhase4Context();
        const passengers = parseSeatPreferenceRows(
            document.getElementById("phase4Preferences").value
        );
        const result = window.optimizeSeatPreferences(availability, passengers);
        if (!result.fulfilled) {
            renderPhase4Result(
                "phase4DpResult",
                `No complete distinct-seat allocation exists.\nPassengers: ${result.requestedCount}\nAvailable seats: ${result.availableCount}\nEnsure every passenger has an eligible available seat and that seats are not assigned twice.`,
                "no-solution",
                "No valid allocation"
            );
            return;
        }

        const assignments = result.assignments.map((assignment) =>
            `${assignment.passengerId} → ${assignment.seatCode} (score ${assignment.score}/5)`
        ).join("\n");
        renderPhase4Result(
            "phase4DpResult",
            `Best complete assignment:\n${assignments}\nTotal preference score: ${result.totalScore}\nEach passenger has one distinct available seat. The result maximizes the sum of the entered scores.`,
            "success",
            "Best allocation found"
        );
    } catch (error) {
        renderPhase4Result("phase4DpResult", `Unable to optimize seats: ${error.message}`, "error", "Check input");
    }
}

function runPhase4RouteSearch() {
    try {
        const source = document.getElementById("phase4RouteSource").value;
        const destination = document.getElementById("phase4RouteDestination").value;
        const maxStopsInput = document.getElementById("phase4MaxStops");
        const maximumStops = maxStopsInput.value.trim()
            ? maxStopsInput.valueAsNumber
            : null;
        const result = window.findBusRouteBacktracking(
            busGraph,
            source,
            destination,
            maximumStops
        );
        if (!result.found) {
            renderPhase4Result(
                "phase4RouteResult",
                `No valid route found from ${source || "the selected source"} to ${destination || "the selected destination"}` +
                    `${maximumStops === null ? "." : ` with at most ${maximumStops} intermediate stop(s).`}`,
                "no-solution",
                "No route found"
            );
            return;
        }

        const distanceText = Number.isFinite(result.distance)
            ? `\nTotal graph distance: ${result.distance} km`
            : "\nTotal graph distance: unavailable (one or more edge distances are missing)";
        renderPhase4Result(
            "phase4RouteResult",
            `Route: ${result.route.join(" → ")}\nIntermediate stops: ${result.stops}${distanceText}\nSearch rule: first valid simple route in graph adjacency order; this is not a shortest-route guarantee.`,
            "success",
            "Route found"
        );
    } catch (error) {
        renderPhase4Result("phase4RouteResult", `Unable to search route: ${error.message}`, "error", "Check input");
    }
}

function togglePassword() {
    const input = document.getElementById("adminPassword");
    const eye = document.getElementById("eye");

    if (!input || !eye) {
        return;
    }

    if (input.type === "password") {
        input.type = "text";
        eye.textContent = "🙈";
    } else {
        input.type = "password";
        eye.textContent = "👁️";
    }
}

function loginUser() {
    const name = document.getElementById("userName")?.value.trim();
    const phone = document.getElementById("phoneNumber")?.value.trim();

    if (!name || !phone) {
        alert("Please enter your name and phone number.");
        return;
    }

    if (!/^\d{10}$/.test(phone)) {
        alert("Phone number must be exactly 10 digits.");
        return;
    }

    state.currentUser = { name, phone };
    document.getElementById("welcomeTitle").textContent = `Your journey starts here, ${name}.`;
    updateHeaderProfile();
    showPage("welcome");
    pushHistory(`User login successful for ${name}.`);

    if (state.pendingHomeSearch) {
        const pendingSearch = state.pendingHomeSearch;
        state.pendingHomeSearch = null;
        startReservation(pendingSearch);
    } else if (state.pendingPhase4Booking) {
        state.pendingPhase4Booking = false;
        usePhase4GreedySeats();
    }
}

function loginAdmin() {
    const username = document.getElementById("adminUsername")?.value.trim();
    const password = document.getElementById("adminPassword")?.value;

    if (!username || !password) {
        alert("Please enter username and password.");
        return;
    }

    if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
        state.adminLoggedIn = true;
        showPage("adminDashboard");
        pushHistory("Admin login successful.");
    } else {
        alert("Invalid admin credentials.");
    }
}

function logout() {
    state.currentUser = null;
    state.selectedBus = null;
    state.selectedSeats = [];
    state.bookingDraft = null;
    state.pendingHomeSearch = null;
    state.pendingPhase4Booking = false;
    document.getElementById("welcomeTitle").textContent = "Your Journey Starts Here";
    updateHeaderProfile();
    showPage("welcome");
    pushHistory("User logged out.");
}

function logoutAdmin() {
    state.adminLoggedIn = false;
    showPage("welcome");
    updateHeaderProfile();
    pushHistory("Admin logged out.");
}

function startReservation(routeSearch = null) {
    state.pendingPhase4Booking = false;
    if (!state.currentUser) {
        showUserLogin("Log in to book a SmartBus ticket.");
        return;
    }

    state.selectedBus = null;
    state.selectedDate = "";
    state.selectedSeats = [];
    state.bookingDraft = null;
    document.getElementById("requestedSeatCount").value = "1";
    document.querySelectorAll(".bus-card").forEach((card) => card.classList.remove("selected"));
    document.getElementById("passengerName").value = state.currentUser.name;
    document.getElementById("passengerPhone").value = state.currentUser.phone;
    goToBusStep(routeSearch);
}

function goToBusStep(routeSearch = null) {
    if (!state.currentUser) {
        alert("Please login first.");
        showPage("userLogin");
        return;
    }

    state.bookingDraft = state.bookingDraft || {
        passengerName: state.currentUser.name,
        passengerPhone: state.currentUser.phone,
        bus: null,
        date: null,
        seat: null
    };

    state.homeRouteSearch = routeSearch;
    state.selectedDate = routeSearch?.date || "";
    state.busSearchFilter = "";
    state.busSortOrder = "";
    document.getElementById("busSearchId").value = "";
    document.getElementById("busSortOrder").value = "";
    renderBusCards(getDisplayedBuses());
    setPhase3Status(
        routeSearch
            ? `Showing scheduled buses from ${routeSearch.from} to ${routeSearch.to} for ${new Date(`${routeSearch.date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.`
            : "Search by Bus ID or sort the bus list below."
    );
    showPage("stepBus");
}

function renderBusCards(buses) {
    const busList = document.getElementById("busList");
    if (!busList) {
        return;
    }

    busList.innerHTML = buses.map((bus) => `
        <div class="bus-card${state.selectedBus?.id === bus.id ? " selected" : ""}"
             data-bus-id="${bus.id}" onclick="selectBus(this, ${bus.id})">
            <div class="bus-card-heading">
                <div>
                    <div class="bus-name">🚌 ${bus.name}</div>
                    <span class="bus-id">Bus ID ${bus.id}</span>
                </div>
                <span class="bus-type">${bus.type === "AC Seater" || bus.type === "AC Sleeper" ? "❄️" : "🪑"} ${bus.type}</span>
            </div>
            <div class="route bus-route"><span>${bus.from}</span><i aria-hidden="true"></i><span>${bus.to}</span></div>
            <div class="bus-time-grid">
                <div><span>DEPARTURE</span><strong>${bus.departure}</strong></div>
                <div><span>ARRIVAL</span><strong>${bus.arrival}</strong></div>
            </div>
            <div class="bus-card-footer">
                <div class="bus-price"><span>Starting from</span><strong>₹${bus.price}</strong><small>/ seat</small></div>
                <button class="bus-book-button" type="button"
                        onclick="event.stopPropagation(); selectBus(this.closest('.bus-card'), ${bus.id})">
                    Select bus <span aria-hidden="true">→</span>
                </button>
            </div>
        </div>
    `).join("");
}

function setPhase3Status(message, status = "") {
    const output = document.getElementById("phase3Status");
    if (!output) {
        return;
    }

    output.textContent = message;
    output.className = `phase3-status${status ? ` ${status}` : ""}`;
}

function getDisplayedBuses() {
    const buses = busCatalog.filter((bus) => {
        const matchesBusId = !state.busSearchFilter || String(bus.id) === state.busSearchFilter;
        const matchesRoute = !state.homeRouteSearch ||
            (bus.from === state.homeRouteSearch.from && bus.to === state.homeRouteSearch.to);
        return matchesBusId && matchesRoute;
    });

    if (state.busSortOrder === "price") {
        return window.insertionSortBuses(buses);
    }

    if (state.busSortOrder === "departure") {
        return window.quickSortBuses(buses);
    }

    return buses;
}

function searchBusFromUI() {
    const busId = document.getElementById("busSearchId").value.trim();
    const method = document.getElementById("busSearchMethod").value;

    if (!/^\d+$/.test(busId)) {
        setPhase3Status("Enter a valid Bus ID.", "not-found");
        return;
    }

    state.homeRouteSearch = null;
    const foundBus = method === "binary"
        ? window.binarySearchBus(busCatalog, busId)
        : window.linearSearchBus(busCatalog, busId);

    if (!foundBus) {
        state.busSearchFilter = busId;
        renderBusCards(getDisplayedBuses());
        setPhase3Status(
            `${method === "binary" ? "Binary Search" : "Linear Search"}: Bus ID ${busId} not found.`,
            "not-found"
        );
        return;
    }

    state.busSearchFilter = String(foundBus.id);
    renderBusCards(getDisplayedBuses());
    setPhase3Status(
        `${method === "binary" ? "Binary Search" : "Linear Search"} found Bus ID ${foundBus.id}: ${foundBus.name} • ${foundBus.from} → ${foundBus.to} • ${foundBus.departure} • ₹${foundBus.price} per seat.`,
        "success"
    );
}

function applyBusSort(sortOrder) {
    state.busSortOrder = sortOrder;
    renderBusCards(getDisplayedBuses());

    if (sortOrder === "price") {
        setPhase3Status("Buses sorted by ticket price (ascending).", "success");
    } else if (sortOrder === "departure") {
        setPhase3Status("Buses sorted by departure time (earliest first).", "success");
    } else {
        setPhase3Status("Search by Bus ID or sort the bus list below.");
    }
}

function runPhase3Demonstration(algorithm) {
    const output = document.getElementById("phase3DemoOutput");
    const busId = document.getElementById("phase3DemoBusId").value.trim();

    if (algorithm === "linear" || algorithm === "binary") {
        if (!/^\d+$/.test(busId)) {
            output.textContent = "Enter a valid Bus ID to run a search demonstration.";
            return;
        }

        const foundBus = algorithm === "linear"
            ? window.linearSearchBus(busCatalog, busId)
            : window.binarySearchBus(busCatalog, busId);

        if (!foundBus) {
            output.textContent = `${algorithm === "linear" ? "Linear Search" : "Binary Search"} result: Bus ID ${busId} not found in the SmartBus catalog.`;
            return;
        }

        output.textContent = `${algorithm === "linear" ? "Linear Search" : "Binary Search"} result: found Bus ${foundBus.id}, ${foundBus.name} (${foundBus.from} → ${foundBus.to}), departing ${foundBus.departure}, ₹${foundBus.price}.`;
        return;
    }

    if (algorithm === "price" || algorithm === "departure") {
        const sortedBuses = algorithm === "price"
            ? window.insertionSortBuses(busCatalog)
            : window.quickSortBuses(busCatalog);
        const algorithmName = algorithm === "price" ? "Insertion Sort" : "Quick Sort";
        const sortedValues = algorithm === "price"
            ? sortedBuses.map((bus) => `Bus ${bus.id} (₹${bus.price})`)
            : sortedBuses.map((bus) => `Bus ${bus.id} (${bus.departure})`);
        output.textContent = `${algorithmName} result — ${sortedValues.join(", ")}.`;
    }
}

function selectBus(card, busId) {

    document.querySelectorAll(".bus-card").forEach((item) => {
        item.classList.remove("selected");
    });

    card.classList.add("selected");

    const selectedBus = busCatalog.find(
        (bus) => bus.id === Number(busId)
    );

    if (!selectedBus) {
        alert("Bus not found. Please try again.");
        return;
    }

    if (state.selectedBus?.id !== selectedBus.id) {
        state.selectedSeats = [];
        state.selectedDate = state.homeRouteSearch?.date || "";
        if (state.bookingDraft) {
            state.bookingDraft.seats = [];
            state.bookingDraft.seat = null;
        }
        document.getElementById("selectedSeat").textContent = "None";
        document.querySelectorAll(".seat").forEach((button) => button.classList.remove("selected"));
        document.getElementById("confirmSeatsButton").disabled = true;
    }

    state.selectedBus = selectedBus;

    if (state.bookingDraft) {
        state.bookingDraft.bus = selectedBus;
    }

    renderTripSummary();

    generateDateOptions();

    goToSeatStep();
}

function goToSeatStep() {
    if (!state.selectedBus) {
        alert("Please select a bus first.");
        return;
    }

    generateDateOptions();
    renderSeatAvailability();
    renderTripSummary();
    updateSeatSelectionUI();
    showPage("stepSeat");
}

function getJourneyDuration(departure, arrival) {
    const toMinutes = (time) => {
        const match = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
        if (!match) {
            return null;
        }

        let hours = Number(match[1]) % 12;
        if (match[3].toUpperCase() === "PM") {
            hours += 12;
        }
        return hours * 60 + Number(match[2]);
    };

    const departureMinutes = toMinutes(departure);
    const arrivalMinutes = toMinutes(arrival);
    if (departureMinutes === null || arrivalMinutes === null) {
        return "";
    }

    let durationMinutes = arrivalMinutes - departureMinutes;
    if (durationMinutes < 0) {
        durationMinutes += 24 * 60;
    }

    const hours = Math.floor(durationMinutes / 60);
    const minutes = durationMinutes % 60;
    return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
}

function renderTripSummary() {
    const tripInfo = document.getElementById("tripInfo");
    if (!tripInfo || !state.selectedBus) {
        return;
    }

    const selectedDate = state.selectedDate
        ? new Date(`${state.selectedDate}T00:00:00`).toLocaleDateString("en-IN", {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric"
        })
        : "Choose a date";
    const duration = getJourneyDuration(state.selectedBus.departure, state.selectedBus.arrival);
    const durationMarkup = duration
        ? `<div class="trip-summary-detail"><span>Duration</span><strong>${duration}</strong></div>`
        : "";

    tripInfo.innerHTML = `
        <div class="trip-summary-route">
            <span class="trip-summary-bus" aria-hidden="true">🚌</span>
            <div><strong>${state.selectedBus.name}</strong><span>Bus ${state.selectedBus.id} · ${state.selectedBus.type}</span></div>
        </div>
        <div class="trip-summary-detail trip-summary-cities"><span>Route</span><strong>${state.selectedBus.from} <i aria-hidden="true">→</i> ${state.selectedBus.to}</strong></div>
        <div class="trip-summary-detail"><span>Departure</span><strong>${state.selectedBus.departure}</strong></div>
        <div class="trip-summary-detail"><span>Arrival</span><strong>${state.selectedBus.arrival}</strong></div>
        <div class="trip-summary-detail"><span>Travel date</span><strong>${selectedDate}</strong></div>
        ${durationMarkup}
    `;
}

function getSeatAvailability() {
    return getSeatAvailabilityFor(state.selectedBus?.id, state.selectedDate);
}

function renderSeatAvailability() {
    const availability = getSeatAvailability();
    const availabilityBySeat = new Map(availability.map((seat) => [seat.seatCode, seat.available]));

    document.querySelectorAll(".seat").forEach((button) => {
        const seatCode = button.textContent.trim();
        const isAvailable = availabilityBySeat.get(seatCode) === true;
        const isSelected = isAvailable && state.selectedSeats.includes(seatCode);
        button.disabled = !isAvailable;
        button.classList.toggle("booked", !isAvailable);
        button.classList.toggle("selected", isSelected);
        button.setAttribute("aria-pressed", String(isSelected));
        button.setAttribute("aria-label", `Seat ${seatCode}, ${isSelected ? "selected" : isAvailable ? "available" : "booked"}`);
    });
}

function updateSeatSelectionUI() {
    const selectedSeat = document.getElementById("selectedSeat");
    const countLabel = document.getElementById("seatMapCount");
    const confirmButton = document.getElementById("confirmSeatsButton");
    const requestedCount = document.getElementById("requestedSeatCount")?.valueAsNumber;
    const selectedText = state.selectedSeats.join(", ");

    if (selectedSeat) {
        selectedSeat.textContent = selectedText || "None selected";
    }
    if (countLabel) {
        countLabel.textContent = `${state.selectedSeats.length} of ${Number.isInteger(requestedCount) ? requestedCount : 0} selected`;
    }
    if (state.bookingDraft) {
        state.bookingDraft.seats = [...state.selectedSeats];
        state.bookingDraft.seat = selectedText || null;
        state.bookingDraft.date = state.selectedDate || null;
    }
    if (confirmButton) {
        confirmButton.disabled = !state.selectedBus ||
            !state.selectedDate ||
            !Number.isInteger(requestedCount) ||
            requestedCount < 1 ||
            state.selectedSeats.length !== requestedCount ||
            !areSelectedSeatsAvailable();
    }
    renderSeatAvailability();
}

function toggleSeatSelection(button) {
    const status = document.getElementById("seatStatus");
    const seatCode = button.textContent.trim();
    const requestedCount = document.getElementById("requestedSeatCount").valueAsNumber;

    if (!state.selectedBus || !state.selectedDate) {
        status.textContent = "Choose a bus and travel date before selecting seats.";
        status.className = "phase3-status not-found";
        return;
    }
    if (button.disabled || !getSeatAvailability().some((seat) => seat.seatCode === seatCode && seat.available)) {
        status.textContent = `Seat ${seatCode} is already booked and cannot be selected.`;
        status.className = "phase3-status not-found";
        return;
    }
    if (!Number.isInteger(requestedCount) || requestedCount < 1) {
        status.textContent = "Enter a valid seat quantity before making a selection.";
        status.className = "phase3-status not-found";
        return;
    }

    const existingIndex = state.selectedSeats.indexOf(seatCode);
    if (existingIndex >= 0) {
        state.selectedSeats.splice(existingIndex, 1);
    } else if (state.selectedSeats.length >= requestedCount) {
        status.textContent = `You requested ${requestedCount} seat${requestedCount === 1 ? "" : "s"}. Remove a seat or increase the quantity to select another.`;
        status.className = "phase3-status not-found";
        return;
    } else {
        state.selectedSeats.push(seatCode);
    }

    updateSeatSelectionUI();
    status.textContent = state.selectedSeats.length === requestedCount
        ? "Seat selection is complete. Continue to passenger details when ready."
        : `${state.selectedSeats.length} of ${requestedCount} seat${requestedCount === 1 ? "" : "s"} selected.`;
    status.className = "phase3-status";
}

function runGreedySeatAllocation() {
    const status = document.getElementById("seatStatus");
    const requestedCount = document.getElementById("requestedSeatCount").valueAsNumber;
    if (!state.selectedBus || !state.selectedDate) {
        status.textContent = "Choose a bus and travel date before allocating seats.";
        status.className = "phase3-status not-found";
        clearGreedySeatAllocation(false);
        return;
    }

    try {
        const result = window.greedySeatAllocation(getSeatAvailability(), requestedCount);
        if (!result.fulfilled) {
            state.selectedSeats = [];
            updateSeatSelectionUI();
            status.textContent = `Insufficient availability: requested ${requestedCount} seat(s), but only ${result.availableCount} are available. No seats were selected.`;
            status.className = "phase3-status not-found";
            return;
        }

        state.selectedSeats = result.selectedSeats;
        updateSeatSelectionUI();
        status.textContent = `Greedy allocation suggested ${state.selectedSeats.length} seat(s): ${state.selectedSeats.join(", ")}. Review the map, then confirm to continue.`;
        status.className = "phase3-status success";
    } catch (error) {
        status.textContent = `Unable to allocate seats: ${error.message}`;
        status.className = "phase3-status not-found";
        clearGreedySeatAllocation(false);
    }
}

function clearGreedySeatAllocation(showMessage = true) {
    state.selectedSeats = [];
    if (state.bookingDraft) {
        state.bookingDraft.seats = [];
        state.bookingDraft.seat = null;
    }
    const selectedSeat = document.getElementById("selectedSeat");
    const confirmButton = document.getElementById("confirmSeatsButton");
    if (selectedSeat) {
        selectedSeat.textContent = "None selected";
    }
    if (confirmButton) {
        confirmButton.disabled = true;
    }
    updateSeatSelectionUI();
    if (showMessage) {
        const status = document.getElementById("seatStatus");
        status.textContent = "Suggested seats cleared. No seat availability was changed.";
        status.className = "phase3-status";
    }
}

function areSelectedSeatsAvailable() {
    const availability = new Map(getSeatAvailability().map((seat) => [seat.seatCode, seat.available]));
    return state.selectedSeats.length > 0 &&
        state.selectedSeats.every((seatCode) => availability.get(seatCode) === true);
}

function goToPassengerStep() {
    const status = document.getElementById("seatStatus");
    if (!state.selectedBus) {
        status.textContent = "Select a bus before continuing.";
        status.className = "phase3-status not-found";
        return;
    }
    if (!state.selectedDate) {
        status.textContent = "Select a travel date before continuing.";
        status.className = "phase3-status not-found";
        return;
    }
    const requestedCount = document.getElementById("requestedSeatCount").valueAsNumber;
    if (!Number.isInteger(requestedCount) || requestedCount < 1 ||
        state.selectedSeats.length !== requestedCount) {
        status.textContent = "Select the full number of requested seats before continuing.";
        status.className = "phase3-status not-found";
        return;
    }
    if (!areSelectedSeatsAvailable()) {
        clearGreedySeatAllocation(false);
        status.textContent = "One or more suggested seats are no longer available. Run the allocator again.";
        status.className = "phase3-status not-found";
        return;
    }

    status.textContent = "Date and suggested seats confirmed.";
    status.className = "phase3-status success";
    state.bookingDraft = state.bookingDraft || {
        passengerName: state.currentUser?.name || "",
        passengerPhone: state.currentUser?.phone || ""
    };
    state.bookingDraft.date = state.selectedDate;
    state.bookingDraft.seats = [...state.selectedSeats];
    state.bookingDraft.seat = state.selectedSeats.join(", ");
    showPage("stepPassenger");
}

function updatePaymentMethodFields() {
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value || "UPI";
    const panels = {
        UPI: document.getElementById("upiBox"),
        Card: document.getElementById("cardBox"),
        Cash: document.getElementById("cashBox")
    };
    Object.entries(panels).forEach(([method, panel]) => {
        if (panel) {
            panel.hidden = method !== paymentMethod;
        }
    });
    document.querySelectorAll(".payment-method").forEach((option) => {
        option.classList.toggle("selected", option.querySelector('input[name="paymentMethod"]')?.checked === true);
    });

    const submitButton = document.getElementById("paymentSubmit");
    if (submitButton) {
        const amount = state.selectedBus
            ? `₹${state.selectedBus.price * state.selectedSeats.length}`
            : "₹0";
        submitButton.textContent = paymentMethod === "Cash"
            ? "Confirm reservation · Pay on boarding"
            : `Pay ${amount} (Demo)`;
    }
}

function formatDemoCardNumber(event) {
    const digits = event.target.value.replace(/\D/g, "").slice(0, 16);
    event.target.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatDemoCardExpiry(event) {
    const digits = event.target.value.replace(/\D/g, "").slice(0, 4);
    event.target.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

function showPayment() {
    const passengerName = document.getElementById("passengerName")?.value.trim();
    const passengerPhone = document.getElementById("passengerPhone")?.value.trim();
    const passengerStatus = document.getElementById("passengerStatus");

    if (!state.selectedBus || !state.selectedDate || state.selectedSeats.length === 0) {
        showPage("stepSeat");
        document.getElementById("seatStatus").textContent = "Choose a bus and travel date, then run and confirm the greedy seat allocation.";
        document.getElementById("seatStatus").className = "phase3-status not-found";
        return;
    }
    if (!areSelectedSeatsAvailable()) {
        showPage("stepSeat");
        clearGreedySeatAllocation(false);
        document.getElementById("seatStatus").textContent = "One or more selected seats are no longer available. Run the allocator again.";
        document.getElementById("seatStatus").className = "phase3-status not-found";
        return;
    }
    if (!passengerName || !/^\d{10}$/.test(passengerPhone)) {
        passengerStatus.textContent = "Enter the passenger name and a valid 10-digit phone number.";
        passengerStatus.className = "phase3-status not-found";
        return;
    }

    passengerStatus.textContent = "";
    passengerStatus.className = "phase3-status";
    state.bookingDraft = {
        ...state.bookingDraft,
        passengerName,
        passengerPhone,
        bus: state.selectedBus,
        date: state.selectedDate,
        seats: [...state.selectedSeats],
        seat: state.selectedSeats.join(", ")
    };

    const total = state.selectedBus.price * state.selectedSeats.length;
    document.getElementById("summaryPassenger").textContent = state.bookingDraft.passengerName;
    document.getElementById("summarySeatCount").textContent =
        `${state.selectedSeats.length} seat${state.selectedSeats.length === 1 ? "" : "s"}`;
    document.getElementById("summaryRoute").textContent = `${state.selectedBus.from} → ${state.selectedBus.to}`;
    document.getElementById("summaryBus").textContent = state.selectedBus.name;
    document.getElementById("summaryDate").textContent = new Date(state.selectedDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    document.getElementById("summarySeat").textContent = state.selectedSeats.join(", ");
    document.getElementById("summaryFare").textContent = `₹${total}`;
    document.getElementById("summaryTotal").textContent = `₹${total}`;
    document.getElementById("paymentStatus").textContent = "";
    updatePaymentMethodFields();
    showPage("payment");
}

function makePayment() {
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value;
    const upiId = document.getElementById("upiId")?.value.trim() || "";
    const paymentStatus = document.getElementById("paymentStatus");

    if (!state.bookingDraft || !state.selectedBus || !state.selectedDate ||
        state.selectedSeats.length === 0) {
        paymentStatus.textContent = "Your booking details are incomplete. Return to the previous step and complete them.";
        paymentStatus.className = "phase3-status not-found";
        return;
    }
    if (!areSelectedSeatsAvailable()) {
        showPage("stepSeat");
        clearGreedySeatAllocation(false);
        document.getElementById("seatStatus").textContent = "One or more selected seats have already been booked. Run the allocator again.";
        document.getElementById("seatStatus").className = "phase3-status not-found";
        return;
    }
    if (!["UPI", "Card", "Cash"].includes(paymentMethod)) {
        paymentStatus.textContent = "Choose a demo payment method.";
        paymentStatus.className = "phase3-status not-found";
        return;
    }
    if (paymentMethod === "UPI" && !/^[\w.-]+@[\w.-]+$/.test(upiId)) {
        paymentStatus.textContent = "Enter a valid demo UPI ID, such as demo@upi.";
        paymentStatus.className = "phase3-status not-found";
        return;
    }
    if (paymentMethod === "Card") {
        const cardName = document.getElementById("cardName").value.trim();
        const cardNumber = document.getElementById("cardNumber").value.replace(/\D/g, "");
        const expiry = document.getElementById("cardExpiry").value;
        const cvv = document.getElementById("cardCvv").value;
        const expiryMatch = expiry.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
        const expiryIsCurrent = expiryMatch && (
            Number(`20${expiryMatch[2]}`) > new Date().getFullYear() ||
            (Number(`20${expiryMatch[2]}`) === new Date().getFullYear() &&
                Number(expiryMatch[1]) >= new Date().getMonth() + 1)
        );

        if (!cardName || cardNumber.length < 13 || cardNumber.length > 16 ||
            !expiryIsCurrent || !/^\d{3,4}$/.test(cvv)) {
            paymentStatus.textContent = "Enter complete sample card details with a valid number, future expiry, and 3–4 digit CVV.";
            paymentStatus.className = "phase3-status not-found";
            return;
        }
    }

    state.bookingDraft.paymentMethod = paymentMethod;
    document.getElementById("upiId").value = "";
    document.getElementById("cardName").value = "";
    document.getElementById("cardNumber").value = "";
    document.getElementById("cardExpiry").value = "";
    document.getElementById("cardCvv").value = "";
    paymentStatus.textContent = paymentMethod === "Cash"
        ? "Cash at boarding selected. No online payment was taken."
        : "Demo payment successful — no money was charged.";
    paymentStatus.className = "phase3-status success";
    confirmBooking();
}

function confirmBooking() {
    if (!state.bookingDraft || !state.selectedBus || !state.selectedDate ||
        state.selectedSeats.length === 0 || !state.bookingDraft.paymentMethod) {
        document.getElementById("paymentStatus").textContent = "Booking cannot be confirmed until all booking and demo payment details are complete.";
        document.getElementById("paymentStatus").className = "phase3-status not-found";
        return;
    }
    if (!areSelectedSeatsAvailable()) {
        document.getElementById("paymentStatus").textContent = "One or more selected seats have already been booked. Return to seat selection and run the allocator again.";
        document.getElementById("paymentStatus").className = "phase3-status not-found";
        return;
    }

    const booking = {
        bookingId: `SB-${Date.now()}`,
        passengerName: state.bookingDraft.passengerName,
        phone: state.bookingDraft.passengerPhone,
        busId: state.selectedBus.id,
        busName: state.selectedBus.name,
        from: state.selectedBus.from,
        to: state.selectedBus.to,
        date: state.selectedDate,
        seats: [...state.selectedSeats],
        seat: state.selectedSeats.join(", "),
        amount: state.selectedBus.price * state.selectedSeats.length,
        paymentMethod: state.bookingDraft.paymentMethod,
        status: "Confirmed"
    };

    reservationList.add(booking);
    renderSeatAvailability();
    pushHistory(`Reservation confirmed for ${booking.passengerName} on ${booking.busName}.`);

    const successDetails = `  
          <div class="ticket-item"><strong>Booking ID:</strong> ${booking.bookingId}</div>
        <div class="ticket-item"><strong>Passenger:</strong> ${booking.passengerName}</div>
        <div class="ticket-item"><strong>Bus:</strong> ${booking.busName}</div>
        <div class="ticket-item"><strong>Route:</strong> ${booking.from} → ${booking.to}</div>
        <div class="ticket-item"><strong>Date:</strong> ${new Date(booking.date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</div>
        <div class="ticket-item"><strong>Seat${booking.seats.length > 1 ? "s" : ""}:</strong> ${booking.seat}</div>
        <div class="ticket-item"><strong>Payment:</strong> ${booking.paymentMethod} (Demo)</div>
        <div class="ticket-item"><strong>Total:</strong> ₹${booking.amount}</div>
    `;

    document.getElementById("bookingDetails").innerHTML = successDetails;
    document.querySelector(".demo-payment-confirmation").textContent = booking.paymentMethod === "Cash"
        ? "Cash at boarding selected — no online payment was taken."
        : "Demo payment was simulated — no money was charged.";
    showPage("success");
}

function newReservation() {
    state.selectedBus = null;
    state.selectedDate = "";
    state.selectedSeats = [];
    state.bookingDraft = null;
    document.getElementById("methodUpi").checked = true;
    document.getElementById("upiId").value = "";
    document.getElementById("cardName").value = "";
    document.getElementById("cardNumber").value = "";
    document.getElementById("cardExpiry").value = "";
    document.getElementById("cardCvv").value = "";
    updatePaymentMethodFields();

    const allButtons = document.querySelectorAll(".date-btn");
    allButtons.forEach((btn) => btn.classList.remove("selected"));

    document.querySelectorAll(".bus-card").forEach((card) => card.classList.remove("selected"));
    document.getElementById("selectedSeat").textContent = "None";
    document.getElementById("requestedSeatCount").value = "1";
    document.getElementById("confirmSeatsButton").disabled = true;
    renderSeatAvailability();
    showPage("welcome");
}

function pushHistory(message) {
    bookingHistory.push({
        message,
        time: new Date().toLocaleString("en-IN")
    });
}

function showHistory() {
    const historyList = document.getElementById("historyList");
    const reservationHistory = document.getElementById("reservationHistory");

    const historyItems = bookingHistory.getAll();
    historyList.innerHTML = historyItems.length > 0
        ? historyItems.map((item) => `<div class="history-item">${item.time} - ${item.message}</div>`).join("")
        : "No history available.";

    const reservations = reservationList.getAll();
    reservationHistory.innerHTML = reservations.length > 0
        ? reservations.map((booking) => `
            <div class="history-item">
                <strong>${booking.bookingId}</strong><br>
                ${booking.passengerName} • ${booking.busName}<br>
                ${booking.from} → ${booking.to} • Seat${booking.seats?.length > 1 ? "s" : ""} ${booking.seat}<br>
                ${new Date(booking.date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
            </div>
        `).join("")
        : "No reservations available.";

    showPage("history");
}

function showAdminHistory() {
    showHistory();
}

function goBackFromHistory() {
    if (state.adminLoggedIn) {
        showPage("adminDashboard");
    } else {
        showPage("welcome");
    }
}

function addPriorityPassenger() {
    const name = document.getElementById("priorityPassengerName")?.value.trim();
    const phone = document.getElementById("priorityPassengerPhone")?.value.trim();
    const category = Number(document.getElementById("priorityCategory")?.value || 3);

    if (!name || !phone) {
        alert("Please enter passenger name and phone number.");
        return;
    }

    const passenger = {
        name,
        phone,
        priority: category,
        categoryName: category === 1 ? "Physically Challenged" : category === 2 ? "Senior Citizen" : "Normal Passenger"
    };

    waitingQueue.enqueue(passenger);
    renderWaitingList();
    pushHistory(`Priority queue: ${name} added as ${passenger.categoryName}.`);

    document.getElementById("priorityPassengerName").value = "";
    document.getElementById("priorityPassengerPhone").value = "";
}

function renderWaitingList() {
    const waitingList = document.getElementById("waitingList");
    const passengers = waitingQueue.getAll();

    if (!waitingList) {
        return;
    }

    if (passengers.length === 0) {
        waitingList.innerHTML = "No passengers in waiting list.";
        return;
    }

    waitingList.innerHTML = passengers.map((passenger, index) => `
        <div class="waiting-item">
            <strong>${index + 1}. ${passenger.name}</strong><br>
            ${passenger.categoryName} • ${passenger.phone}
        </div>
    `).join("");
}

function servePriorityPassenger() {
    const served = waitingQueue.dequeue();
    if (!served) {
        alert("No passengers in queue.");
        return;
    }

    pushHistory(`Priority queue served: ${served.name}.`);
    renderWaitingList();
    alert(`${served.name} has been served.`);
}

function showPriorityQueue() {
    renderWaitingList();
    showPage("priorityQueue");
}

function showEmergency() {
    showPage("emergency");
}

function arrangeAlternativeBus() {
    const bus = document.getElementById("emergencyBus")?.value || "SmartBus Express";
    const problem = document.getElementById("emergencyProblem")?.value || "Puncture";
    const destination = document.getElementById("emergencyDestination")?.value.trim() || "Destination";

    const resultBox = document.getElementById("emergencyResult");
    if (!resultBox) {
        return;
    }

    resultBox.classList.remove("hidden");
    resultBox.innerHTML = `
        <strong>Emergency arrangement created</strong>
        <p>${bus} is facing a ${problem.toLowerCase()} issue.</p>
        <p>An alternative bus has been dispatched for passengers heading to ${destination}.</p>
    `;

    pushHistory(`Emergency support arranged for ${bus} due to ${problem}.`);
}

function goBackFromEmergency() {
    if (state.adminLoggedIn) {
        showPage("adminDashboard");
    } else {
        showPage("welcome");
    }
}

function renderRouteMapFromSelection() {
    const startCity = document.getElementById("journeyStart")?.value;
    const destinationCity = document.getElementById("journeyDestination")?.value;
    const journeyResult = document.getElementById("journeyResult");
    const map = document.getElementById("routeMap");

    if (map) {
        map.style.display = "block";
    }

    if (!startCity || !destinationCity) {
        renderRouteMap([]);
        if (journeyResult) {
            journeyResult.textContent = "Select your starting city and destination, then click Find BFS Route.";
        }
        return;
    }

    renderRouteMap([]);
    if (journeyResult) {
        if (startCity === destinationCity) {
            journeyResult.textContent = "Please choose a different destination.";
        } else {
            journeyResult.textContent = "Select your starting city and destination, then click Find BFS Route.";
        }
    }
}

function renderRouteMap(route) {
    const edgesGroup = document.getElementById("routeMapEdges");
    const labelsGroup = document.getElementById("routeMapLabels");
    const nodesGroup = document.getElementById("routeMapNodes");
    const busMarker = document.getElementById("routeMapBus");

    if (!edgesGroup || !labelsGroup || !nodesGroup || !busMarker) {
        return;
    }

    edgesGroup.innerHTML = "";
    labelsGroup.innerHTML = "";
    nodesGroup.innerHTML = "";

    const routeSet = new Set(Array.isArray(route) ? route : []);
    const isEdgeSelected = (cityA, cityB) => {
        if (!Array.isArray(route) || route.length < 2) {
            return false;
        }

        for (let index = 0; index < route.length - 1; index += 1) {
            const current = route[index];
            const next = route[index + 1];

            if ((current === cityA && next === cityB) || (current === cityB && next === cityA)) {
                return true;
            }
        }

        return false;
    };

    Object.entries(routeMapData).forEach(([city, position]) => {
        const x = position.x;
        const y = position.y;

        const node = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        node.setAttribute("cx", x);
        node.setAttribute("cy", y);
        node.setAttribute("r", routeSet.has(city) ? 12 : 9);
        node.setAttribute("fill", routeSet.has(city) ? "#f9b934" : "#4da6a6");
        node.setAttribute("stroke", "#ffffff");
        node.setAttribute("stroke-width", "2");
        nodesGroup.appendChild(node);

        const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
        label.setAttribute("x", x + 14);
        label.setAttribute("y", y + 5);
        label.setAttribute("fill", "#123d4a");
        label.setAttribute("font-size", "11");
        label.setAttribute("font-weight", "600");
        label.textContent = city;
        labelsGroup.appendChild(label);
    });

    const connectionPairs = [
        ["Bengaluru", "Mysuru"],
        ["Bengaluru", "Chennai"],
        ["Bengaluru", "Hyderabad"],
        ["Mysuru", "Mangalore"],
        ["Chennai", "Puducherry"]
    ];

    connectionPairs.forEach(([cityA, cityB]) => {
        const start = routeMapData[cityA];
        const end = routeMapData[cityB];
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        const selected = isEdgeSelected(cityA, cityB);

        line.setAttribute("x1", start.x);
        line.setAttribute("x2", end.x);
        line.setAttribute("y1", start.y);
        line.setAttribute("y2", end.y);
        line.setAttribute("stroke", selected ? "#f9b934" : "#7db8b3");
        line.setAttribute("stroke-width", selected ? "4" : "2.5");
        line.setAttribute("stroke-linecap", "round");
        line.setAttribute("opacity", selected ? "1" : "0.75");
        edgesGroup.appendChild(line);
    });

    const startCity = document.getElementById("journeyStart")?.value;
    const destinationCity = document.getElementById("journeyDestination")?.value;
    const journeyResult = document.getElementById("journeyResult");

    if (!route || route.length === 0) {
        busMarker.classList.add("hidden");
        if (startCity && destinationCity) {
            if (journeyResult) {
                journeyResult.textContent = "Select your starting city and destination, then click Find BFS Route.";
            }
        }
        return;
    }

    const totalDistance = busGraph.getRouteDistance(route);
    if (journeyResult) {
        journeyResult.textContent = `Best route: ${route.join(" → ")} • ${totalDistance} km by BFS.`;
    }

    const busPosition = routeMapData[route[route.length - 1]];
    busMarker.setAttribute("transform", `translate(${busPosition.x}, ${busPosition.y})`);
    busMarker.classList.remove("hidden");

    const trackingPanel = document.getElementById("trackingPanel");
    if (trackingPanel) {
        trackingPanel.classList.remove("hidden");
    }
}

function planJourney() {
    const startCity = document.getElementById("journeyStart")?.value;
    const destinationCity = document.getElementById("journeyDestination")?.value;

    if (!startCity || !destinationCity) {
        alert("Please choose both starting city and destination.");
        return;
    }

    if (startCity === destinationCity) {
        alert("Please choose different starting and destination cities.");
        return;
    }

    const route = busGraph.findRouteBFS(startCity, destinationCity);

    if (!route || route.length === 0) {
        document.getElementById("journeyResult").textContent =
            `No route found from ${startCity} to ${destinationCity}.`;
        renderRouteMap([]);
        return;
    }

    const totalDistance = busGraph.getRouteDistance(route);
    renderRouteMap(route);
    document.getElementById("journeyResult").textContent =
        `BFS route: ${route.join(" → ")} • ${totalDistance} km`;

    const trackingCurrentCity = document.getElementById("trackingCurrentCity");
    const trackingNextStop = document.getElementById("trackingNextStop");
    const trackingDistance = document.getElementById("trackingDistance");
    const trackingRemaining = document.getElementById("trackingRemaining");
    const trackingStatus = document.getElementById("trackingStatus");

    if (trackingCurrentCity && trackingNextStop &&
        trackingDistance && trackingRemaining && trackingStatus) {

        trackingCurrentCity.textContent = startCity;
        trackingNextStop.textContent = route[1] || "Destination reached";
        trackingDistance.textContent = "0 km";
        trackingRemaining.textContent = `${totalDistance} km`;
        trackingStatus.textContent = "Route is ready for demo tracking.";
    }
}
function startJourneyTracking() {
    const startCity = document.getElementById("journeyStart")?.value;
    const destinationCity = document.getElementById("journeyDestination")?.value;

    if (!startCity || !destinationCity) {
        alert("Choose a route before starting trip tracking.");
        return;
    }

    const route = busGraph.findRouteBFS(startCity, destinationCity);
    if (!route || route.length < 2) {
        alert("No valid route available for tracking.");
        return;
    }

    const fullDistance = busGraph.getRouteDistance(route);
    const progressBar = document.getElementById("trackingProgress");
    const trackingCurrentCity = document.getElementById("trackingCurrentCity");
    const trackingNextStop = document.getElementById("trackingNextStop");
    const trackingDistance = document.getElementById("trackingDistance");
    const trackingRemaining = document.getElementById("trackingRemaining");
    const trackingStatus = document.getElementById("trackingStatus");
    const button = document.getElementById("trackingButton");

    if (state.trackingTimer) {
        clearInterval(state.trackingTimer);
    }

    let stopIndex = 0;
    let travelled = 0;
    const routeStops = route;
    const distancePerStop = Math.max(1, Math.floor(fullDistance / Math.max(routeStops.length - 1, 1)));

    button.textContent = "Tracking in progress...";
    button.disabled = true;

    state.trackingTimer = setInterval(() => {
        const currentCity = routeStops[stopIndex];
        const nextCity = routeStops[stopIndex + 1] || destinationCity;

        trackingCurrentCity.textContent = currentCity;
        trackingNextStop.textContent = nextCity;

        travelled += distancePerStop;
        const percent = Math.min(100, Math.floor((travelled / fullDistance) * 100));
        progressBar.style.width = `${percent}%`;
        progressBar.setAttribute("aria-valuenow", percent);

        trackingDistance.textContent = `${Math.min(travelled, fullDistance)} km`;
        trackingRemaining.textContent = `${Math.max(fullDistance - travelled, 0)} km`;
        trackingStatus.textContent = `${currentCity} → ${nextCity} in progress.`;

        stopIndex += 1;

        if (stopIndex >= routeStops.length - 1) {
            clearInterval(state.trackingTimer);
            trackingCurrentCity.textContent = destinationCity;
            trackingNextStop.textContent = "Destination reached";
            trackingDistance.textContent = `${fullDistance} km`;
            trackingRemaining.textContent = "0 km";
            trackingStatus.textContent = `Bus has reached ${destinationCity}.`;
            button.textContent = "Restart demo tracking";
            button.disabled = false;
        }
    }, 1200);
}

function showJourneyPlanner() {
    populateJourneyCities();
    showPage("journeyPlanner");

    const map = document.getElementById("routeMap");
    if (map) {
        map.style.display = "block";
    }

    const trackingPanel = document.getElementById("trackingPanel");
    if (trackingPanel) {
        trackingPanel.classList.add("hidden");
    }

    const journeyResult = document.getElementById("journeyResult");
    if (journeyResult) {
        journeyResult.textContent = "Select your starting city and destination, then click Find BFS Route.";
    }

    renderRouteMap([]);
}

function showPageById(pageId) {
    showPage(pageId);
}

window.addEventListener("DOMContentLoaded", initializeProject);

window.loginUser = loginUser;
window.loginAdmin = loginAdmin;
window.togglePassword = togglePassword;
window.showPage = showPage;
window.openPhase4Demo = openPhase4Demo;
window.closePhase4Demo = closePhase4Demo;
window.runPhase4Greedy = runPhase4Greedy;
window.usePhase4GreedySeats = usePhase4GreedySeats;
window.runPhase4SeatOptimization = runPhase4SeatOptimization;
window.runPhase4RouteSearch = runPhase4RouteSearch;
window.startReservation = startReservation;
window.goToBusStep = goToBusStep;
window.selectBus = selectBus;
window.goToSeatStep = goToSeatStep;
window.toggleSeatSelection = toggleSeatSelection;
window.runGreedySeatAllocation = runGreedySeatAllocation;
window.clearGreedySeatAllocation = clearGreedySeatAllocation;
window.showPayment = showPayment;
window.makePayment = makePayment;
window.confirmBooking = confirmBooking;
window.newReservation = newReservation;
window.showHistory = showHistory;
window.goBackFromHistory = goBackFromHistory;
window.logout = logout;
window.logoutAdmin = logoutAdmin;
window.showAdminHistory = showAdminHistory;
window.showPriorityQueue = showPriorityQueue;
window.addPriorityPassenger = addPriorityPassenger;
window.servePriorityPassenger = servePriorityPassenger;
window.showEmergency = showEmergency;
window.arrangeAlternativeBus = arrangeAlternativeBus;
window.goBackFromEmergency = goBackFromEmergency;
window.planJourney = planJourney;
window.startJourneyTracking = startJourneyTracking;
window.showJourneyPlanner = showJourneyPlanner;
window.selectDate = selectDate;
window.renderRouteMapFromSelection = renderRouteMapFromSelection;
window.renderRouteMap = renderRouteMap;
window.showPageById = showPageById;