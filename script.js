function showPage(pageId) {

    // Find all the pages
    const pages = document.querySelectorAll('.page');

    // Hide every page
    pages.forEach(function(page) {
        page.classList.add('hidden');
    });

    // Find the page we want to show
    const selectedPage = document.getElementById(pageId);

    // Show that page
    selectedPage.classList.remove('hidden');
    if (pageId === "home") {
    updateDashboard();
}
updateMobileNavigation(pageId);
}
// Our collection of memory boards
let boards = [];

// Load saved boards when the website opens
try {
    boards = JSON.parse(localStorage.getItem("myLifeBoards")) || [];
} catch (error) {
    console.error("Could not load saved boards:", error);
    boards = [];
}

// Save boards to this browser
function saveBoards() {
    try {
        localStorage.setItem("myLifeBoards", JSON.stringify(boards));
        return true;
    } catch (error) {
        alert("Storage is full! Your latest change could not be saved.");
        return false;
    }
}

// Create a new board
function createBoard() {
    const input = document.getElementById("boardName");
    const name = input.value.trim();

    if (name === "") {
        alert("Give your board a cute name first! 🌷");
        return;
    }

    const newBoard = {
        id: crypto.randomUUID(),
        name: name,
        photos: []
    };

    boards.push(newBoard);

    if (!saveBoards()) {
        boards.pop();
        return;
    }

    input.value = "";
    displayBoards();
}

// Delete a board
function deleteBoard(boardId) {
    if (!confirm("Delete this board and all its photos?")) {
        return;
    }

    const previousBoards = boards;
    boards = boards.filter(board => board.id !== boardId);

    if (!saveBoards()) {
        boards = previousBoards;
        return;
    }

    displayBoards();
}

// Upload a photo to a board
// Upload a photo with extra validation
// Create a smaller JPEG copy of a photo
async function compressPhoto(file) {
    const bitmap = await createImageBitmap(file);

    try {
        let maxSize = 1200;

        for (let attempt = 0; attempt < 5; attempt++) {
            const scale = Math.min(
                1,
                maxSize / Math.max(bitmap.width, bitmap.height)
            );

            const canvas = document.createElement("canvas");

            canvas.width = Math.max(
                1,
                Math.round(bitmap.width * scale)
            );

            canvas.height = Math.max(
                1,
                Math.round(bitmap.height * scale)
            );

            const context = canvas.getContext("2d");

            if (!context) {
                throw new Error("Image processing unavailable");
            }

            // White background for transparent images
            context.fillStyle = "#FFFFFF";
            context.fillRect(0, 0, canvas.width, canvas.height);

            context.drawImage(
                bitmap,
                0,
                0,
                canvas.width,
                canvas.height
            );

            const quality = Math.max(0.45, 0.82 - attempt * 0.08);

            const result = canvas.toDataURL("image/jpeg", quality);

            // Keep the saved image small enough for localStorage
            if (
                result.startsWith("data:image/jpeg;base64,") &&
                result.length <= 350000
            ) {
                return result;
            }

            maxSize = Math.round(maxSize * 0.75);
        }

        throw new Error("Photo could not be compressed enough");

    } finally {
        bitmap.close();
    }
}


// Upload a photo to a memory board
async function uploadPhoto(boardId, input) {
    const file = input.files[0];

    if (!file) return;

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
        alert(
            "Please choose a JPG, PNG, or WebP photo. " +
            "Some iPhone HEIC photos may need conversion first."
        );
        input.value = "";
        return;
    }

    if (file.size === 0 || file.size > 15 * 1024 * 1024) {
        alert("Please choose a photo smaller than 15 MB.");
        input.value = "";
        return;
    }

    const board = boards.find(board => board.id === boardId);

    if (!board) {
        input.value = "";
        return;
    }

    try {
        // Create a smaller copy
        const compressedImage = await compressPhoto(file);

        const title = prompt(
            "🎀 Give this memory a title:",
            "A little moment ♡"
        );

        if (title === null) return;

        const description = prompt(
            "💌 Describe this memory:",
            ""
        );

        if (description === null) return;

        const photo = {
            id: crypto.randomUUID(),
            src: compressedImage,
            title: title.trim().slice(0, 200) ||
                "A little moment ♡",
            description: description.trim().slice(0, 5000),
            date: new Date().toLocaleDateString()
        };

        board.photos.push(photo);

        if (!saveBoards()) {
            board.photos.pop();
            return;
        }

        displayBoards();

    } catch (error) {
        console.error("Photo processing failed:", error);

        alert(
            "This photo couldn't be processed. " +
            "Try a JPEG copy or a smaller image."
        );

    } finally {
        input.value = "";
    }
}

// Delete an individual photo
function deletePhoto(boardId, photoId) {
    const board = boards.find(board => board.id === boardId);

    if (!board) return;

    if (!confirm("Remove this photo?")) return;

    const previousPhotos = board.photos;

    board.photos = board.photos.filter(photo => photo.id !== photoId);

    if (!saveBoards()) {
        board.photos = previousPhotos;
        return;
    }

    displayBoards();
}

// Show all boards on the page
// Keep track of which board is open
let openBoardId = null;

// Open an individual memory board
function openBoard(boardId) {
    openBoardId = boardId;
    displayBoards();
}

// Return to the board gallery
function closeBoard() {
    openBoardId = null;
    displayBoards();
}
function displayBoards() {
    const gallery = document.getElementById("boardsContainer");
    const detail = document.getElementById("boardDetail");
    const controls = document.querySelector(".board-controls");

    gallery.replaceChildren();
    detail.replaceChildren();

    // Show the gallery when no board is open
    if (openBoardId === null) {
        gallery.classList.remove("hidden");
        detail.classList.add("hidden");
        controls.classList.remove("hidden");

        if (boards.length === 0) {
            const message = document.createElement("p");
            message.className = "empty-message";
            message.textContent =
                "No boards yet! Create your first collection ♡";

            gallery.appendChild(message);
            return;
        }

        boards.forEach(function(board) {
            const cover = document.createElement("button");
            cover.type = "button";
            cover.className = "board-cover";

            const collage = document.createElement("div");
            collage.className = "board-collage";

            // Use up to three photos for the cover
            const coverPhotos = board.photos.slice(0, 3);

            if (coverPhotos.length === 0) {
                const placeholder = document.createElement("div");
                placeholder.className = "board-placeholder";
                placeholder.textContent = "♡";
                collage.appendChild(placeholder);
            } else {
                coverPhotos.forEach(function(photo) {
                    const image = document.createElement("img");
                    image.src = photo.src;
                    image.alt = "";
                    collage.appendChild(image);
                });
            }

            const title = document.createElement("h3");
            title.textContent = board.name;

            const count = document.createElement("p");
            const total = board.photos.length;

            count.textContent =
                total + (total === 1 ? " memory" : " memories");

            cover.appendChild(collage);
            cover.appendChild(title);
            cover.appendChild(count);

            cover.addEventListener("click", function() {
                openBoard(board.id);
            });

            gallery.appendChild(cover);
        });

        return;
    }

    // Find the selected board
    const board = boards.find(item => item.id === openBoardId);

    if (!board) {
        openBoardId = null;
        displayBoards();
        return;
    }

    gallery.classList.add("hidden");
    detail.classList.remove("hidden");
    controls.classList.add("hidden");

    const header = document.createElement("div");
    header.className = "board-detail-header";

    const backButton = document.createElement("button");
    backButton.textContent = "← All Boards";

    backButton.addEventListener("click", closeBoard);

    const title = document.createElement("h3");
    title.textContent = board.name;

    const count = document.createElement("p");
    count.textContent = board.photos.length + " memories ♡";

    header.appendChild(backButton);
    header.appendChild(title);
    header.appendChild(count);

    const actions = document.createElement("div");
    actions.className = "board-detail-actions";

    const uploadLabel = document.createElement("label");
    uploadLabel.textContent = "Add a memory 📸 ";

    const uploadInput = document.createElement("input");
    uploadInput.type = "file";
    uploadInput.accept = ".jpg,.jpeg,.png,.gif,.webp";
    uploadInput.className = "photo-upload";

    uploadInput.addEventListener("change", function() {
        uploadPhoto(board.id, uploadInput);
    });

    uploadLabel.appendChild(uploadInput);

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Delete Board";

    deleteButton.addEventListener("click", function() {
        deleteBoard(board.id);
        closeBoard();
    });

    actions.appendChild(uploadLabel);
    actions.appendChild(deleteButton);

    const grid = document.createElement("div");
    grid.className = "photo-grid";

    if (board.photos.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent =
            "This board is waiting for its first memory ♡";

        grid.appendChild(message);
    }

    board.photos.forEach(function(photo) {
        const card = document.createElement("div");
        card.className = "photo-card";

        const image = document.createElement("img");
        image.src = photo.src;
        image.alt = photo.title || "Memory photo";

        const photoTitle = document.createElement("h4");
        photoTitle.textContent =
            photo.title || "A little moment ♡";

        const description = document.createElement("p");
        description.textContent = photo.description || "";

        const date = document.createElement("small");
        date.textContent = photo.date || "";

        const editButton = document.createElement("button");
        editButton.textContent = "✏️ Edit";

        editButton.addEventListener("click", function() {
            editPhoto(board.id, photo.id);
        });

        const removeButton = document.createElement("button");
        removeButton.className = "delete-button";
        removeButton.textContent = "Remove ♡";

        removeButton.addEventListener("click", function() {
            deletePhoto(board.id, photo.id);
        });

        card.appendChild(image);
        card.appendChild(photoTitle);
        card.appendChild(description);
        card.appendChild(date);
        card.appendChild(document.createElement("br"));
        card.appendChild(editButton);
        card.appendChild(removeButton);

        grid.appendChild(card);
    });

    detail.appendChild(header);
    detail.appendChild(actions);
    detail.appendChild(grid);
}

// Display saved boards when the page loads
displayBoards();
function editPhoto(boardId, photoId) {
    const board = boards.find(board => board.id === boardId);

    if (!board) return;

    const photo = board.photos.find(photo => photo.id === photoId);

    if (!photo) return;

    const newTitle = prompt(
        "🎀 Edit your memory title:",
        photo.title || ""
    );

    if (newTitle === null) return;

    const newDescription = prompt(
        "💌 Edit your memory description:",
        photo.description || ""
    );

    if (newDescription === null) return;

    const oldTitle = photo.title;
    const oldDescription = photo.description;

    photo.title = newTitle.trim() || "A little moment ♡";
    photo.description = newDescription.trim();

    if (!saveBoards()) {
        photo.title = oldTitle;
        photo.description = oldDescription;
        return;
    }

    displayBoards();
}
// Change the app's color theme
function changeTheme(theme) {

    // Apply the chosen theme
    document.documentElement.setAttribute("data-theme", theme);

    // Save the theme in the browser
    localStorage.setItem("myLifeTheme", theme);
}

// Load the saved theme when the website opens
const savedTheme = localStorage.getItem("myLifeTheme") || "strawberry";

// Apply the saved theme
changeTheme(savedTheme);

// Update the dropdown to show the saved theme
document.getElementById("themeSelect").value = savedTheme;
// =========================
// MY LITTLE NOTES
// =========================

// Load saved notes
let notes = [];

try {
    notes = JSON.parse(localStorage.getItem("myLifeNotes")) || [];
} catch (error) {
    console.error("Could not load notes:", error);
    notes = [];
}

// Save notes to browser storage
function saveNotes() {
    try {
        localStorage.setItem("myLifeNotes", JSON.stringify(notes));
        return true;
    } catch (error) {
        alert("Your notes could not be saved. Browser storage may be full.");
        return false;
    }
}

// Create a new note
function createNote() {
    const titleInput = document.getElementById("noteTitle");
    const contentInput = document.getElementById("noteContent");
    const colorInput = document.getElementById("noteColor");

    const title = titleInput.value.trim();
    const content = contentInput.value.trim();
    const color = colorInput.value;

    if (!title || !content) {
        alert("Please add a title and some text first! 🌷");
        return;
    }

    const newNote = {
        id: crypto.randomUUID(),
        title: title,
        content: content,
        color: color,
        date: new Date().toLocaleDateString()
    };

    notes.unshift(newNote);

    if (!saveNotes()) {
        notes.shift();
        return;
    }

    titleInput.value = "";
    contentInput.value = "";
    colorInput.value = "pink";

    displayNotes();
}

// Delete a note
function deleteNote(noteId) {
    if (!confirm("Delete this little note?")) return;

    const previousNotes = notes;

    notes = notes.filter(note => note.id !== noteId);

    if (!saveNotes()) {
        notes = previousNotes;
        return;
    }

    displayNotes();
}

// Edit a note
function editNote(noteId) {
    const note = notes.find(note => note.id === noteId);

    if (!note) return;

    const newTitle = prompt("Edit your note title:", note.title);

    if (newTitle === null) return;

    const newContent = prompt("Edit your note:", note.content);

    if (newContent === null) return;

    if (!newTitle.trim() || !newContent.trim()) {
        alert("Your note needs a title and some text.");
        return;
    }

    const oldTitle = note.title;
    const oldContent = note.content;

    note.title = newTitle.trim();
    note.content = newContent.trim();

    if (!saveNotes()) {
        note.title = oldTitle;
        note.content = oldContent;
        return;
    }

    displayNotes();
}

// Display all notes
function displayNotes() {
    const container = document.getElementById("notesContainer");

    container.innerHTML = "";

    if (notes.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = "No notes yet! Write your first little thought ♡";
        container.appendChild(message);
        return;
    }

    notes.forEach(function(note) {
        const card = document.createElement("div");

        const allowedColors = ["pink", "lavender", "green", "yellow", "blue"];
        const safeColor = allowedColors.includes(note.color) ? note.color : "pink";

        card.className = "note-card note-" + safeColor;

        const title = document.createElement("h3");
        title.textContent = note.title;

        const content = document.createElement("p");
        content.textContent = note.content;

        const date = document.createElement("small");
        date.textContent = note.date;

        const editButton = document.createElement("button");
        editButton.textContent = "✏️ Edit";

        editButton.addEventListener("click", function() {
            editNote(note.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-button";
        deleteButton.textContent = "🗑️ Delete";

        deleteButton.addEventListener("click", function() {
            deleteNote(note.id);
        });

        card.appendChild(title);
        card.appendChild(content);
        card.appendChild(date);
        card.appendChild(editButton);
        card.appendChild(deleteButton);

        container.appendChild(card);
    });
}

// Show saved notes when the website loads
displayNotes();
// =========================
// MY LITTLE HABITS
// =========================

// Load saved habits
let habits = [];

try {
    habits = JSON.parse(localStorage.getItem("myLifeHabits")) || [];
} catch (error) {
    console.error("Could not load habits:", error);
    habits = [];
}

// Get today's date in local time
function getToday() {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Create a new habit
function createHabit() {
    const input = document.getElementById("habitName");
    const name = input.value.trim();

    if (!name) {
        alert("Give your habit a name first! 🌷");
        return;
    }

    const newHabit = {
        id: crypto.randomUUID(),
        name: name,
        completedDates: []
    };

    habits.push(newHabit);

    saveHabits();

    input.value = "";

    displayHabits();
}

// Save habits
function saveHabits() {
    localStorage.setItem("myLifeHabits", JSON.stringify(habits));
}

// Check or uncheck a habit
function toggleHabit(habitId) {
    const habit = habits.find(habit => habit.id === habitId);

    if (!habit) return;

    const today = getToday();

    if (habit.completedDates.includes(today)) {
        habit.completedDates = habit.completedDates.filter(
            date => date !== today
        );
    } else {
        habit.completedDates.push(today);
    }

    saveHabits();
    displayHabits();
}

// Delete a habit
function deleteHabit(habitId) {
    if (!confirm("Delete this habit and its progress?")) return;

    habits = habits.filter(habit => habit.id !== habitId);

    saveHabits();
    displayHabits();
}

// Calculate the current streak
function calculateStreak(completedDates) {
    const completed = new Set(completedDates);

    let streak = 0;
    const date = new Date();

    // If not completed today, start checking yesterday
    if (!completed.has(getToday())) {
        date.setDate(date.getDate() - 1);
    }

    while (true) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        const dateString = `${year}-${month}-${day}`;

        if (!completed.has(dateString)) break;

        streak++;

        date.setDate(date.getDate() - 1);
    }

    return streak;
}

// Update the daily progress bar
function updateHabitProgress() {
    const today = getToday();

    const total = habits.length;

    const completed = habits.filter(habit =>
        habit.completedDates.includes(today)
    ).length;

    const percentage = total === 0 ? 0 : (completed / total) * 100;

    document.getElementById("habitProgressText").textContent =
        `${completed} of ${total} habits completed today ♡`;

    document.getElementById("habitProgressFill").style.width =
        percentage + "%";
}

// Display habits
function displayHabits() {
    const container = document.getElementById("habitsContainer");

    container.innerHTML = "";

    if (habits.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = "No habits yet! Add your first little goal ♡";
        container.appendChild(message);
    }

    habits.forEach(function(habit) {
        const card = document.createElement("div");
        card.className = "habit-card";

        const info = document.createElement("div");
        info.className = "habit-info";

        const title = document.createElement("h3");
        title.textContent = "🌷 " + habit.name;

        const streak = document.createElement("p");
        streak.textContent =
            "🔥 " + calculateStreak(habit.completedDates) + " day streak";

        info.appendChild(title);
        info.appendChild(streak);

        const actions = document.createElement("div");
        actions.className = "habit-actions";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "habit-check";
        checkbox.checked = habit.completedDates.includes(getToday());

        checkbox.addEventListener("change", function() {
            toggleHabit(habit.id);
        });

        const label = document.createElement("label");
        label.textContent = "Done today ♡";

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-button";
        deleteButton.textContent = "🗑️";

        deleteButton.addEventListener("click", function() {
            deleteHabit(habit.id);
        });

        actions.appendChild(checkbox);
        actions.appendChild(label);
        actions.appendChild(deleteButton);

        card.appendChild(info);
        card.appendChild(actions);

        container.appendChild(card);
    });

    updateHabitProgress();
}

// Show saved habits when the website opens
displayHabits();
// =========================
// MY GOALS & DREAMS
// =========================

// Load saved goals
let goals = [];

try {
    goals = JSON.parse(localStorage.getItem("myLifeGoals")) || [];
} catch (error) {
    console.error("Could not load goals:", error);
    goals = [];
}

// Save goals
function saveGoals() {
    try {
        localStorage.setItem("myLifeGoals", JSON.stringify(goals));
        return true;
    } catch (error) {
        alert("Your goals could not be saved. Browser storage may be full.");
        return false;
    }
}

// Create a goal
function createGoal() {
    const nameInput = document.getElementById("goalName");
    const categoryInput = document.getElementById("goalCategory");
    const dateInput = document.getElementById("goalDate");

    const name = nameInput.value.trim();

    if (!name) {
        alert("Give your goal a name first! 🌷");
        return;
    }

    const newGoal = {
        id: crypto.randomUUID(),
        name: name,
        category: categoryInput.value,
        targetDate: dateInput.value,
        completed: false
    };

    goals.push(newGoal);

    if (!saveGoals()) {
        goals.pop();
        return;
    }

    nameInput.value = "";
    dateInput.value = "";

    displayGoals();
}

// Complete or uncomplete a goal
function toggleGoal(goalId) {
    const goal = goals.find(goal => goal.id === goalId);

    if (!goal) return;

    goal.completed = !goal.completed;

    if (!saveGoals()) {
        goal.completed = !goal.completed;
        return;
    }

    displayGoals();
}

// Delete a goal
function deleteGoal(goalId) {
    if (!confirm("Delete this goal?")) return;

    const previousGoals = goals;

    goals = goals.filter(goal => goal.id !== goalId);

    if (!saveGoals()) {
        goals = previousGoals;
        return;
    }

    displayGoals();
}

// Update progress bar
function updateGoalProgress() {
    const total = goals.length;
    const completed = goals.filter(goal => goal.completed).length;

    const percentage = total === 0 ? 0 : (completed / total) * 100;

    document.getElementById("goalProgressText").textContent =
        `${completed} of ${total} goals completed ♡`;

    document.getElementById("goalProgressFill").style.width =
        percentage + "%";
}

// Display goals
function displayGoals() {
    const container = document.getElementById("goalsContainer");

    container.innerHTML = "";

    if (goals.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = "No goals yet! Dream up something wonderful ♡";
        container.appendChild(message);
    }

    const categoryNames = {
        personal: "🌷 Personal",
        school: "📚 School & Learning",
        health: "🌿 Health & Wellness",
        travel: "✈️ Travel & Adventures",
        creative: "🎨 Creative Projects",
        bucket: "⭐ Bucket List"
    };

    goals.forEach(function(goal) {
        const card = document.createElement("div");
        card.className = "goal-card";

        if (goal.completed) {
            card.classList.add("goal-completed");
        }

        const info = document.createElement("div");
        info.className = "goal-info";

        const title = document.createElement("h3");
        title.textContent = goal.name;

        const category = document.createElement("p");
        category.textContent =
            categoryNames[goal.category] || "🌷 Personal";

        const date = document.createElement("p");

        if (goal.targetDate) {
            date.textContent = "📅 Target: " + goal.targetDate;
        }

        info.appendChild(title);
        info.appendChild(category);
        info.appendChild(date);

        const actions = document.createElement("div");
        actions.className = "goal-actions";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "goal-check";
        checkbox.checked = goal.completed;

        checkbox.addEventListener("change", function() {
            toggleGoal(goal.id);
        });

        const label = document.createElement("label");
        label.textContent = "Completed ♡";

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-button";
        deleteButton.textContent = "🗑️";

        deleteButton.addEventListener("click", function() {
            deleteGoal(goal.id);
        });

        actions.appendChild(checkbox);
        actions.appendChild(label);
        actions.appendChild(deleteButton);

        card.appendChild(info);
        card.appendChild(actions);

        container.appendChild(card);
    });

    updateGoalProgress();
}

// Show saved goals when the website opens
displayGoals();
// =========================
// BACKUP & RESTORE
// =========================

// Download a backup of the app
function exportBackup() {

    const backup = {
        app: "My Little Life",
        version: 1,
        exportedAt: new Date().toISOString(),

        boards: boards,
        notes: notes,
        habits: habits,
        goals: goals,

        theme: localStorage.getItem("myLifeTheme") || "strawberry"
    };

    // Convert our information into JSON text
    const json = JSON.stringify(backup, null, 2);

    // Create a downloadable file
    const blob = new Blob(
        [json],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;

    const date = new Date().toISOString().slice(0, 10);

    link.download = `my-little-life-backup-${date}.json`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    alert("Your little memories have been backed up! 💗");
}
// Restore a previously downloaded backup
// Restore a backup with additional safety checks
function importBackup() {
    const input = document.getElementById("backupFile");
    const file = input.files[0];

    if (!file) {
        alert("Please choose a backup file first! 🌷");
        return;
    }

    // Limit the size of imported backups
    if (file.size > 8 * 1024 * 1024) {
        alert("This backup is too large for this version of the app.");
        return;
    }

    const reader = new FileReader();

    reader.onload = function(event) {
        try {
            const backup = JSON.parse(event.target.result);

            // Check the basic backup structure
            if (
                !backup ||
                backup.app !== "My Little Life" ||
                backup.version !== 1 ||
                !Array.isArray(backup.boards) ||
                !Array.isArray(backup.notes) ||
                !Array.isArray(backup.habits) ||
                !Array.isArray(backup.goals)
            ) {
                throw new Error("Invalid backup structure");
            }

            // Limit the number of saved items
            if (
                backup.boards.length > 100 ||
                backup.notes.length > 1000 ||
                backup.habits.length > 100 ||
                backup.goals.length > 1000
            ) {
                throw new Error("Too many items in backup");
            }

            // Helper for checking text
            function validText(value, maxLength) {
                return (
                    typeof value === "string" &&
                    value.length <= maxLength
                );
            }

            // Helper for checking dates
            function validDate(value) {
                return (
                    typeof value === "string" &&
                    /^\d{4}-\d{2}-\d{2}$/.test(value)
                );
            }

            // Check memory boards and photos
            const validBoards = backup.boards.every(board =>
                board &&
                validText(board.id, 100) &&
                validText(board.name, 50) &&
                Array.isArray(board.photos) &&
                board.photos.length <= 100 &&
                board.photos.every(photo =>
                    photo &&
                    validText(photo.id, 100) &&
                    typeof photo.src === "string" &&
                    photo.src.length <= 750000 &&
                    /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/i
                        .test(photo.src) &&
                    validText(photo.title || "", 200) &&
                    validText(photo.description || "", 5000) &&
                    validText(photo.date || "", 100)
                )
            );

            // Check notes
            const validNotes = backup.notes.every(note =>
                note &&
                validText(note.id, 100) &&
                validText(note.title, 80) &&
                validText(note.content, 20000) &&
                ["pink", "lavender", "green", "yellow", "blue"]
                    .includes(note.color) &&
                validText(note.date, 100)
            );

            // Check habits
            const validHabits = backup.habits.every(habit =>
                habit &&
                validText(habit.id, 100) &&
                validText(habit.name, 60) &&
                Array.isArray(habit.completedDates) &&
                habit.completedDates.length <= 10000 &&
                habit.completedDates.every(validDate)
            );

            // Check goals
            const validGoals = backup.goals.every(goal =>
                goal &&
                validText(goal.id, 100) &&
                validText(goal.name, 100) &&
                [
                    "personal", "school", "health",
                    "travel", "creative", "bucket"
                ].includes(goal.category) &&
                (
                    goal.targetDate === "" ||
                    validDate(goal.targetDate)
                ) &&
                typeof goal.completed === "boolean"
            );

            if (
                !validBoards ||
                !validNotes ||
                !validHabits ||
                !validGoals
            ) {
                throw new Error("Backup contains invalid information");
            }

            // Check the selected theme
            const allowedThemes = [
                "strawberry",
                "lavender",
                "matcha",
                "honey",
                "blueberry"
            ];

            const theme = allowedThemes.includes(backup.theme)
                ? backup.theme
                : "strawberry";

            // Ask before replacing current data
            const confirmed = confirm(
                "This will replace your current saved information. Continue?"
            );

            if (!confirmed) return;

            const keys = [
                "myLifeBoards",
                "myLifeNotes",
                "myLifeHabits",
                "myLifeGoals",
                "myLifeTheme"
            ];

            // Remember current values in case saving fails
            const previous = keys.map(key =>
                localStorage.getItem(key)
            );

            const values = [
                JSON.stringify(backup.boards),
                JSON.stringify(backup.notes),
                JSON.stringify(backup.habits),
                JSON.stringify(backup.goals),
                theme
            ];

            try {
                keys.forEach((key, index) => {
                    localStorage.setItem(key, values[index]);
                });
            } catch (saveError) {
                // Attempt to restore the previous values
                keys.forEach((key, index) => {
                    try {
                        if (previous[index] === null) {
                            localStorage.removeItem(key);
                        } else {
                            localStorage.setItem(key, previous[index]);
                        }
                    } catch (rollbackError) {
                        console.error(
                            "Could not restore previous value:",
                            key,
                            rollbackError
                        );
                    }
                });

                throw new Error(
                    "Storage failed. Your previous data was restored where possible."
                );
            }

            alert("Backup restored successfully! 💗");
            location.reload();

        } catch (error) {
            console.error("Import failed:", error);

            alert(
                "This backup could not be restored. " +
                "Please check that it is a valid My Little Life backup."
            );
        }
    };

    reader.onerror = function() {
        alert("The backup file could not be read.");
    };

    reader.readAsText(file);
}

// =========================
// PHOTO DATABASE
// =========================

// Open or create our photo database
function openPhotoDatabase() {
    return new Promise(function(resolve, reject) {

        const request = indexedDB.open("MyLittleLifePhotos", 1);

        // Runs when the database is first created
        request.onupgradeneeded = function() {
            const database = request.result;

            if (!database.objectStoreNames.contains("photos")) {
                database.createObjectStore("photos", {
                    keyPath: "id"
                });
            }
        };

        request.onsuccess = function() {
            resolve(request.result);
        };

        request.onerror = function() {
            reject(request.error);
        };

        request.onblocked = function() {
            reject(new Error("Database opening was blocked."));
        };
    });
}

// Test that our database can save and read information
async function testPhotoDatabase() {
    const status = document.getElementById("databaseStatus");

    status.textContent = "Testing database... ♡";

    let database;

    try {
        database = await openPhotoDatabase();

        const testId = "temporary-database-test";

        // Save a temporary test record
        await new Promise(function(resolve, reject) {
            const transaction = database.transaction(
                "photos",
                "readwrite"
            );

            transaction.objectStore("photos").put({
                id: testId,
                title: "My first database test ♡"
            });

            transaction.oncomplete = resolve;
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
        });

        // Read the record back
        const savedRecord = await new Promise(function(resolve, reject) {
            const transaction = database.transaction(
                "photos",
                "readonly"
            );

            const request = transaction.objectStore("photos").get(testId);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });

        if (!savedRecord || savedRecord.title !== "My first database test ♡") {
            throw new Error("Database test record was not found.");
        }

        // Remove the temporary test record
        await new Promise(function(resolve, reject) {
            const transaction = database.transaction(
                "photos",
                "readwrite"
            );

            transaction.objectStore("photos").delete(testId);

            transaction.oncomplete = resolve;
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
        });

        status.textContent = "✅ Database test successful! ♡";

    } catch (error) {
        console.error("Database test failed:", error);

        status.textContent =
            "❌ Database test failed. Check the browser console.";

    } finally {
        if (database) {
            database.close();
        }
    }
}

// =========================
// PERSONAL HOME DASHBOARD
// =========================

function updateDashboard() {

    // Today's date
    const dateElement = document.getElementById("dashboardDate");

    if (!dateElement) return;

    const today = new Date();

    dateElement.textContent = today.toLocaleDateString(
        "en-US",
        {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric"
        }
    );

    // =====================
    // RECENT MEMORIES
    // =====================

    const photoContainer = document.getElementById("dashboardPhotos");

    photoContainer.replaceChildren();

    const allPhotos = boards.flatMap(board => board.photos);

    // Show the latest three uploaded photos
    const recentPhotos = allPhotos.slice(-3).reverse();

    if (recentPhotos.length === 0) {
        const message = document.createElement("p");

        message.textContent =
            "Your favorite little moments will appear here ♡";

        photoContainer.appendChild(message);
    } else {
        recentPhotos.forEach(function(photo) {
            const image = document.createElement("img");

            image.src = photo.src;
            image.alt = photo.title || "Memory photo";

            photoContainer.appendChild(image);
        });
    }

    // =====================
    // HABIT PROGRESS
    // =====================

    const todayString = getToday();

    const totalHabits = habits.length;

    const completedHabits = habits.filter(habit =>
        habit.completedDates.includes(todayString)
    ).length;

    const habitPercentage = totalHabits === 0
        ? 0
        : (completedHabits / totalHabits) * 100;

    document.getElementById("dashboardHabits").textContent =
        `${completedHabits} of ${totalHabits} habits completed today ♡`;

    document.getElementById("dashboardHabitFill").style.width =
        habitPercentage + "%";

    // =====================
    // GOAL PROGRESS
    // =====================

    const totalGoals = goals.length;

    const completedGoals = goals.filter(goal =>
        goal.completed
    ).length;

    const goalPercentage = totalGoals === 0
        ? 0
        : (completedGoals / totalGoals) * 100;

    document.getElementById("dashboardGoals").textContent =
        `${completedGoals} of ${totalGoals} dreams completed ♡`;

    document.getElementById("dashboardGoalFill").style.width =
        goalPercentage + "%";
}

// Display dashboard when the app first opens
updateDashboard();

// =========================
// MOBILE NAVIGATION
// =========================

function updateMobileNavigation(pageId) {
    const buttons = document.querySelectorAll(
        ".mobile-nav button"
    );

    buttons.forEach(function(button) {
        const isActive = button.dataset.page === pageId;

        button.classList.toggle("active", isActive);

        if (isActive) {
            button.setAttribute("aria-current", "page");
        } else {
            button.removeAttribute("aria-current");
        }
    });
}

// Highlight Home when the app first opens
updateMobileNavigation("home");