
 // @ts-nocheck

document.addEventListener("DOMContentLoaded", function() {

    // =====================================
    // DATA
    // =====================================

    let trackers = [];

    try {
        trackers = JSON.parse(
            localStorage.getItem("personalTrackers") || "[]"
        );
    } catch (error) {
        trackers = [];
    }

    let currentTracker = null;
    let currentCategory = null;
    let undoData = null;
    let entrySearch = "";

    let selectionMode = false;
    let selectedEntries = new Set();
    let pressTimer = null;
    let longPressTriggered = false;

    const button = document.getElementById("addTracker");
    const trackerList = document.getElementById("trackerList");
    const mainContainer = document.querySelector(".container");

    const detailView = document.createElement("section");
    detailView.id = "detailView";
    detailView.hidden = true;
    mainContainer.appendChild(detailView);


    // =====================================
    // SAVE DATA
    // =====================================

    function saveTrackers() {
        localStorage.setItem(
            "personalTrackers",
            JSON.stringify(trackers)
        );
    }


    // =====================================
    // DISPLAY TRACKERS
    // =====================================

    function displayTrackers() {

        trackerList.innerHTML = "";

        if (!trackers.length) {
            trackerList.innerHTML = `
                <div class="empty-state">
                    <h3>No trackers yet</h3>
                    <p>Create your first tracker!</p>
                </div>
            `;
            return;
        }

        trackers.forEach((tracker, index) => {

            const card = document.createElement("div");
            card.className = "tracker-card";

            const title = document.createElement("h3");
            title.textContent = tracker.name;

            const info = document.createElement("p");
            info.textContent = "Open tracker →";

            const remove = document.createElement("button");
            remove.textContent = "Delete";
            remove.className = "delete-button";

            remove.onclick = function(event) {
                event.stopPropagation();
                deleteTracker(index);
            };

            card.append(title, info, remove);

            card.onclick = function() {
                openTracker(tracker.id);
            };

            trackerList.appendChild(card);
        });
    }


    // =====================================
    // CREATE TRACKER
    // =====================================

    function addTracker() {

        const name = prompt("What would you like to name your tracker?");

        if (!name || !name.trim()) return;

        trackers.push({
            id: Date.now() + Math.random(),
            name: name.trim(),
            categories: []
        });

        saveTrackers();
        displayTrackers();
    }


    // =====================================
    // DELETE TRACKER
    // =====================================

    function deleteTracker(index) {

        const tracker = trackers[index];

        if (!tracker) return;

        if (!confirm(
            `Delete "${tracker.name}" and everything inside it?`
        )) return;

        undoData = {
            trackers: JSON.parse(JSON.stringify(trackers))
        };

        trackers.splice(index, 1);

        saveTrackers();
        displayTrackers();
        showUndo();
    }


    // =====================================
    // UNDO DELETION
    // =====================================

    function showUndo() {

        let message = document.getElementById("undoMessage");

        if (message) message.remove();

        message = document.createElement("div");
        message.id = "undoMessage";

        const text = document.createElement("span");
        text.textContent = "Tracker deleted.";

        const undoButton = document.createElement("button");
        undoButton.textContent = "UNDO";

        undoButton.onclick = function() {

            if (!undoData) return;

            trackers = undoData.trackers;
            undoData = null;

            saveTrackers();
            displayTrackers();

            message.remove();
        };

        message.append(text, undoButton);
        document.body.appendChild(message);
    }


    // =====================================
    // OPEN TRACKER
    // =====================================

    function openTracker(id) {

        currentTracker = trackers.find(
            tracker => tracker.id === id
        );

        if (!currentTracker) return;

        document.querySelector(".welcome").hidden = true;
        document.querySelector(".tracker-section").hidden = true;

        detailView.hidden = false;

        displayCategories();
    }


    // =====================================
    // DISPLAY CATEGORIES
    // =====================================

    function displayCategories() {

        exitSelection();

        detailView.innerHTML = "";

        const back = document.createElement("button");
        back.textContent = "← Back to Trackers";
        back.className = "back-button";

        back.onclick = function() {

            detailView.hidden = true;

            document.querySelector(".welcome").hidden = false;
            document.querySelector(".tracker-section").hidden = false;

            currentTracker = null;
            currentCategory = null;
        };

        const heading = document.createElement("h2");
        heading.textContent = currentTracker.name;

        const description = document.createElement("p");
        description.textContent = "Organize your tracker into categories.";

        const section = document.createElement("div");
        section.className = "section-heading";

        const title = document.createElement("h3");
        title.textContent = "Categories";

        const add = document.createElement("button");
        add.textContent = "+ Add Category";
        add.onclick = addCategory;

        section.append(title, add);

        const list = document.createElement("div");
        list.className = "tracker-grid";

        currentTracker.categories.forEach(category => {

            const card = document.createElement("div");
            card.className = "tracker-card";

            const name = document.createElement("h3");
            name.textContent = category.name;

            const count = document.createElement("p");
            count.textContent =
                `${category.entries.length} entries`;

            const remove = document.createElement("button");
            remove.textContent = "Delete";
            remove.className = "delete-button";

            remove.onclick = function(event) {

                event.stopPropagation();

                if (!confirm(
                    `Delete "${category.name}" and everything inside it?`
                )) return;

                currentTracker.categories =
                    currentTracker.categories.filter(
                        item => item.id !== category.id
                    );

                saveTrackers();
                displayCategories();
            };

            card.append(name, count, remove);

            card.onclick = function() {
                openCategory(category.id);
            };

            list.appendChild(card);
        });

        if (!currentTracker.categories.length) {
            list.innerHTML = `
                <div class="empty-state">
                    <h3>No categories yet</h3>
                    <p>Add your first category!</p>
                </div>
            `;
        }

        detailView.append(
            back,
            heading,
            description,
            section,
            list
        );
    }


    // =====================================
    // CREATE CATEGORY
    // =====================================

    function addCategory() {

        const name = prompt("Name your new category:");

        if (!name || !name.trim()) return;

        currentTracker.categories.push({
            id: Date.now() + Math.random(),
            name: name.trim(),
            entries: [],
            subcategories: []
        });

        saveTrackers();
        displayCategories();
    }


    // =====================================
    // OPEN CATEGORY
    // =====================================

    function openCategory(id) {

        currentCategory = currentTracker.categories.find(
            category => category.id === id
        );

        if (!currentCategory) return;

        exitSelection();
        displayEntries();
    }


    // =====================================
    // SELECTION MODE
    // =====================================

    function enterSelection(entryId) {

        selectionMode = true;
        selectedEntries.clear();

        selectedEntries.add(entryId);

        displayEntries();
    }


    function exitSelection() {

        selectionMode = false;
        selectedEntries.clear();

        if (pressTimer) {
            clearTimeout(pressTimer);
            pressTimer = null;
        }
    }


    function toggleEntrySelection(entryId) {

        if (selectedEntries.has(entryId)) {
            selectedEntries.delete(entryId);
        } else {
            selectedEntries.add(entryId);
        }

        if (selectedEntries.size === 0) {
            exitSelection();
        }

        displayEntries();
    }


    function toggleSelectAll() {

        if (!currentCategory) return;

        if (
            selectedEntries.size ===
            currentCategory.entries.length
        ) {
            selectedEntries.clear();
        } else {
            selectedEntries = new Set(
                currentCategory.entries.map(entry => entry.id)
            );
        }

        displayEntries();
    }


    // =====================================
    // APPLY CHECKBOX OR QUANTITY TO SELECTED
    // =====================================

    function applyToSelected(type) {

        if (!currentCategory || selectedEntries.size === 0) {
            return;
        }

        const selected = currentCategory.entries.filter(
            entry => selectedEntries.has(entry.id)
        );

        if (!selected.length) return;

        if (type === "quantity") {

            const answer = prompt(
                `Enter one target quantity for all ${selected.length} selected entries:`
            );

            if (answer === null) return;

            if (
                answer.trim() === "" ||
                !Number.isFinite(Number(answer)) ||
                Number(answer) <= 0
            ) {
                alert("Please enter a valid target greater than zero.");
                return;
            }

            const target = Number(answer);

            if (!confirm(
                `Apply Quantity with a target of ${target} to ${selected.length} entries?`
            )) return;

            selected.forEach(entry => {

                if (entry.type !== "quantity") {
                    entry.current = 0;
                }

                entry.type = "quantity";
                entry.target = target;

                if (typeof entry.current !== "number") {
                    entry.current = 0;
                }

                delete entry.completed;
            });

        } else if (type === "checkbox") {

            if (!confirm(
                `Convert ${selected.length} selected entries to checkboxes?`
            )) return;

            selected.forEach(entry => {

                entry.type = "checkbox";
                entry.completed = false;

                delete entry.current;
                delete entry.target;
            });
        }

        saveTrackers();

        exitSelection();
        displayEntries();
    }


    // =====================================
    // EDIT ONE ENTRY'S TYPE
    // =====================================

    function editEntrySettings(entry) {

        const choice = prompt(
            `Edit tracking type for "${entry.name}"\n\n` +
            "1 - Checkbox\n" +
            "2 - Quantity\n\n" +
            "Enter 1 or 2:"
        );

        if (choice === null) return;

        if (choice !== "1" && choice !== "2") {
            alert("Please choose 1 or 2.");
            return;
        }

        if (choice === "1") {

            if (entry.type === "checkbox") {
                alert("This entry is already a checkbox.");
                return;
            }

            if (!confirm("Switch this entry to a checkbox?")) return;

            entry.type = "checkbox";
            entry.completed = false;

            delete entry.current;
            delete entry.target;

        } else {

            const answer = prompt(
                "What is the target quantity?",
                String(entry.target || "")
            );

            if (answer === null) return;

            if (
                answer.trim() === "" ||
                !Number.isFinite(Number(answer)) ||
                Number(answer) <= 0
            ) {
                alert("Please enter a valid target.");
                return;
            }

            if (entry.type !== "quantity") {
                entry.current = 0;
            }

            entry.type = "quantity";
            entry.target = Number(answer);

            if (typeof entry.current !== "number") {
                entry.current = 0;
            }

            delete entry.completed;
        }

        saveTrackers();
        displayEntries();
    }


    // =====================================
    // DISPLAY ENTRIES
    // =====================================

    function displayEntries() {

        detailView.innerHTML = "";

        const back = document.createElement("button");
        back.textContent = "← Back to Categories";
        back.className = "back-button";

        back.onclick = function() {
            exitSelection();
            displayCategories();
        };

        const heading = document.createElement("h2");
        heading.textContent = currentCategory.name;

        const section = document.createElement("div");
        section.className = "section-heading";

        const title = document.createElement("h3");
        title.textContent = "Entries";

        const actions = document.createElement("div");
        actions.className = "entry-actions";

        const quickAdd = document.createElement("button");
        quickAdd.textContent = "Quick Add";
        quickAdd.onclick = addBulkEntries;

        const add = document.createElement("button");
        add.textContent = "+ Add Entry";
        add.onclick = addEntry;

        const imageAdd = document.createElement("button");
        imageAdd.textContent = "📷 Import Picture";
        imageAdd.onclick = importPicture;

        actions.append(quickAdd, add, imageAdd);
        section.append(title, actions);

        const list = document.createElement("div");
        list.className = "entry-list";
      // ENTRY SEARCH BAR
const searchBox = document.createElement("input");
      alert("SEARCH BAR CODE IS RUNNING!");
searchBox.type = "search";
searchBox.id = "entrySearch";
searchBox.className = "entry-search";
searchBox.placeholder = "🔎 Search entries...";
searchBox.value = entrySearch;

searchBox.oninput = function() {
    const cursorPosition = searchBox.selectionStart;
    entrySearch = searchBox.value;
    displayEntries();

    const updatedSearch = document.getElementById("entrySearch");
    updatedSearch.focus();
    updatedSearch.setSelectionRange(cursorPosition, cursorPosition);
};

        // =================================
        // BULK SELECTION TOOLBAR
        // =================================

        if (selectionMode) {

            const toolbar = document.createElement("div");
            toolbar.className = "bulk-toolbar";

            const selectedText = document.createElement("strong");
            selectedText.textContent =
                `${selectedEntries.size} selected`;

            const selectAll = document.createElement("button");

            selectAll.textContent =
                selectedEntries.size === currentCategory.entries.length
                    ? "Deselect All"
                    : "Select All";

            selectAll.onclick = toggleSelectAll;

            const checkboxButton = document.createElement("button");
            checkboxButton.textContent = "☑ Checkbox";
            checkboxButton.onclick = function() {
                applyToSelected("checkbox");
            };

            const quantityButton = document.createElement("button");
            quantityButton.textContent = "# Quantity";
            quantityButton.onclick = function() {
                applyToSelected("quantity");
            };

            const cancelButton = document.createElement("button");
            cancelButton.textContent = "Cancel";
            cancelButton.className = "back-button";
            cancelButton.onclick = function() {
                exitSelection();
                displayEntries();
            };

            toolbar.append(
                selectedText,
                selectAll,
                checkboxButton,
                quantityButton,
                cancelButton
            );

            detailView.append(
                back,
                heading,
                toolbar,
                section
            );

        } else {

            detailView.append(
                back,
                heading,
                section
            );
        }


        // =================================
        // INDIVIDUAL ENTRIES
        // =================================

        const filteredEntries = currentCategory.entries.filter(entry =>
    entry.name.toLowerCase().includes(entrySearch.trim().toLowerCase())
);

filteredEntries.forEach(entry => {

            if (!entry.type) {
                entry.type = "checkbox";
            }

            const item = document.createElement("div");
            item.className = "entry-item";

            if (selectionMode && selectedEntries.has(entry.id)) {
                item.classList.add("selected-entry");
            }

            const content = document.createElement("div");
            content.className = "entry-content";

            const name = document.createElement("strong");
            name.textContent = entry.name;

            content.appendChild(name);


            // =================================
            // QUANTITY ENTRY
            // =================================

            let addButton = null;
            let subtractButton = null;

            if (entry.type === "quantity") {

                if (typeof entry.current !== "number") {
                    entry.current = 0;
                }

                if (
                    typeof entry.target !== "number" ||
                    entry.target <= 0
                ) {
                    entry.target = 1;
                }

                const quantityRow = document.createElement("div");
                quantityRow.className = "quantity-controls";

                const current = document.createElement("input");
                current.type = "number";
                current.min = "0";
                current.value = entry.current;

                const separator = document.createElement("span");
                separator.textContent = "/";

                const target = document.createElement("input");
                target.type = "number";
                target.min = "1";
                target.value = entry.target;

                quantityRow.append(current, separator, target);


                // PROGRESS BAR

                const progressTrack = document.createElement("div");
                progressTrack.className = "progress-track";

                const progressFill = document.createElement("div");
                progressFill.className = "progress-fill";

                progressTrack.appendChild(progressFill);

                const progressLabel = document.createElement("p");
                progressLabel.className = "quantity-progress";


                function updateProgressBar() {

                    const percentage = Math.min(
                        100,
                        Math.max(
                            0,
                            (entry.current / entry.target) * 100
                        )
                    );

                    progressFill.style.width = percentage + "%";

                    progressLabel.textContent =
                        `${Math.round(percentage)}% completed`;
                }


                function updateQuantity() {

                    const currentValue = Number(current.value);
                    const targetValue = Number(target.value);

                    if (
                        current.value.trim() === "" ||
                        target.value.trim() === "" ||
                        !Number.isFinite(currentValue) ||
                        currentValue < 0 ||
                        !Number.isFinite(targetValue) ||
                        targetValue <= 0
                    ) {
                        alert("Please enter valid quantities.");

                        current.value = entry.current;
                        target.value = entry.target;
                        return;
                    }

                    entry.current = currentValue;
                    entry.target = targetValue;

                    saveTrackers();
                    updateProgressBar();
                }

                current.onchange = updateQuantity;
                target.onchange = updateQuantity;


                // PLUS BUTTON

                addButton = document.createElement("button");
                addButton.textContent = "+";
                addButton.className = "edit-entry-button";

                addButton.onclick = function() {
                    entry.current += 1;
                    saveTrackers();
                    displayEntries();
                };


                // MINUS BUTTON

                subtractButton = document.createElement("button");
                subtractButton.textContent = "−";
                subtractButton.className = "edit-entry-button";

                subtractButton.onclick = function() {
                    entry.current = Math.max(0, entry.current - 1);
                    saveTrackers();
                    displayEntries();
                };


                updateProgressBar();

                content.append(
                    quantityRow,
                    progressTrack,
                    progressLabel
                );


            // =================================
            // CHECKBOX ENTRY
            // =================================

            } else {

                const checkbox = document.createElement("input");
                checkbox.type = "checkbox";
                checkbox.checked = !!entry.completed;

                checkbox.onchange = function() {
                    entry.completed = checkbox.checked;
                    saveTrackers();
                    displayEntries();
                };

                item.appendChild(checkbox);

                if (entry.completed) {
                    name.classList.add("completed-entry");
                }
            }


            // =================================
            // SELECTION CHECKBOX
            // =================================

            if (selectionMode) {

                const selectBox = document.createElement("input");
                selectBox.type = "checkbox";
                selectBox.className = "bulk-select-checkbox";
                selectBox.checked = selectedEntries.has(entry.id);

                selectBox.onclick = function(event) {
                    event.stopPropagation();
                };

                selectBox.onchange = function() {
                    toggleEntrySelection(entry.id);
                };

                item.prepend(selectBox);

            } else {

                // Long press to enter selection mode.
                item.addEventListener("pointerdown", function(event) {

                    if (
                        event.target.closest("button") ||
                        event.target.closest("input")
                    ) return;

                    longPressTriggered = false;

                    pressTimer = setTimeout(function() {
                        longPressTriggered = true;
                        enterSelection(entry.id);
                    }, 550);

                });

                item.addEventListener("pointerup", function() {
                    if (pressTimer) {
                        clearTimeout(pressTimer);
                        pressTimer = null;
                    }
                });

                item.addEventListener("pointerleave", function() {
                    if (pressTimer) {
                        clearTimeout(pressTimer);
                        pressTimer = null;
                    }
                });

                item.addEventListener("pointercancel", function() {
                    if (pressTimer) {
                        clearTimeout(pressTimer);
                        pressTimer = null;
                    }
                });

                item.addEventListener("contextmenu", function(event) {
                    event.preventDefault();
                });
            }


            // =================================
            // EDIT TYPE BUTTON
            // =================================

            const settings = document.createElement("button");
            settings.textContent = "Edit Type";
            settings.className = "edit-entry-button";

            settings.onclick = function() {
                editEntrySettings(entry);
            };


            // =================================
            // DELETE ENTRY BUTTON
            // =================================

            const remove = document.createElement("button");
            remove.textContent = "×";
            remove.className = "entry-delete";

            remove.onclick = function() {

                if (!confirm(`Delete "${entry.name}"?`)) return;

                currentCategory.entries =
                    currentCategory.entries.filter(
                        item => item.id !== entry.id
                    );

                selectedEntries.delete(entry.id);

                saveTrackers();
                displayEntries();
            };


            // =================================
            // ADD BUTTONS
            // =================================

            if (selectionMode) {

                item.append(
                    content,
                    settings,
                    remove
                );

            } else if (addButton && subtractButton) {

                item.append(
                    content,
                    subtractButton,
                    addButton,
                    settings,
                    remove
                );

            } else {

                item.append(
                    content,
                    settings,
                    remove
                );
            }

            list.appendChild(item);
        });


        if (!currentCategory.entries.length) {
    list.innerHTML = `
        <div class="empty-state">
            <h3>No entries yet</h3>
            <p>Add your first item!</p>
        </div>
    `;
} else if (!filteredEntries.length) {
    list.innerHTML = `
        <div class="empty-state">
            <h3>No matching entries</h3>
            <p>Try another search.</p>
        </div>
    `;
}

section.appendChild(searchBox);
detailView.appendChild(list);
    }


    // =====================================
    // ADD SINGLE ENTRY
    // =====================================

    function addEntry() {

        const name = prompt("Name your entry:");

        if (!name || !name.trim()) return;

        const type = prompt(
            "Choose entry type:\n\n" +
            "1 - Checkbox\n" +
            "2 - Quantity"
        );

        if (type !== "1" && type !== "2") {
            alert("Please choose 1 or 2.");
            return;
        }

        const entry = {
            id: Date.now() + Math.random(),
            name: name.trim()
        };

        if (type === "2") {

            const target = prompt("What is your target quantity?");

            if (
                target === null ||
                target.trim() === "" ||
                !Number.isFinite(Number(target)) ||
                Number(target) <= 0
            ) {
                alert("Please enter a valid target.");
                return;
            }

            entry.type = "quantity";
            entry.current = 0;
            entry.target = Number(target);

        } else {

            entry.type = "checkbox";
            entry.completed = false;
        }

        currentCategory.entries.push(entry);

        saveTrackers();
        displayEntries();
    }


    // =====================================
    // QUICK ADD
    // =====================================

    function addBulkEntries() {

        const input = prompt(
            "Enter your list.\n\n" +
            "Separate names with periods, commas, semicolons, or new lines.\n\n" +
            "Example: Wood. Stone. Iron. Gold."
        );

        if (!input || !input.trim()) return;

        const names = input
            .split(/[.,;\n]+/)
            .map(name => name.trim())
            .filter(name => name.length > 0);

        if (!names.length) return;

        if (!confirm(`Add ${names.length} entries?`)) return;

        names.forEach(name => {

            currentCategory.entries.push({
                id: Date.now() + Math.random(),
                name: name,
                type: "checkbox",
                completed: false
            });

        });

        saveTrackers();
        displayEntries();

        alert(`${names.length} entries added!`);
    }


    // =====================================
    // PICTURE IMPORT
    // =====================================

    async function importPicture() {

        if (!window.Tesseract) {
            alert(
                "Text recognition could not load. Check your internet connection."
            );
            return;
        }

        const fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "image/*";

        fileInput.onchange = async function() {

            const file = fileInput.files[0];

            if (!file) return;

            const status = document.createElement("div");
            status.className = "empty-state";
            status.textContent = "Reading your picture...";

            detailView.appendChild(status);

            try {

                const result = await Tesseract.recognize(
                    file,
                    "eng",
                    {
                        logger: function(info) {

                            if (info.status === "recognizing text") {
                                status.textContent =
                                    "Reading picture: " +
                                    Math.round(info.progress * 100) + "%";
                            }

                        }
                    }
                );

                status.remove();

                const lines = result.data.text
                    .split(/\r?\n/)
                    .map(line => line.trim())
                    .filter(line => line.length > 0);

                const detected = lines.map(line => {

                    const completed =
                        /[✓✔☑☒]|^\s*\[x\]/i.test(line);

                    const name = line
                        .replace(/^[\s•\-*☐☑☒✓✔]+/, "")
                        .replace(/^\[x\]\s*/i, "")
                        .replace(/^\[\s\]\s*/, "")
                        .trim();

                    return {
                        name: name,
                        completed: completed
                    };

                }).filter(entry => entry.name.length > 0);

                if (!detected.length) {
                    alert("No entries were detected.");
                    return;
                }

                reviewImportedEntries(detected);

            } catch (error) {

                status.remove();

                alert("Picture import failed. Please try again.");

                console.error(error);
            }
        };

        fileInput.click();
    }


    // =====================================
    // REVIEW IMPORTED ENTRIES
    // =====================================

    function reviewImportedEntries(entries) {

        const overlay = document.createElement("div");
        overlay.className = "import-overlay";

        const panel = document.createElement("div");
        panel.className = "import-panel";

        const heading = document.createElement("h2");
        heading.textContent = "Review Imported Entries";

        const description = document.createElement("p");
        description.textContent =
            "Check the names and completion marks before adding.";

        const list = document.createElement("div");
        list.className = "import-review-list";

        entries.forEach(entry => {

            const row = document.createElement("div");
            row.className = "import-review-row";

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.checked = entry.completed;

            const name = document.createElement("input");
            name.type = "text";
            name.value = entry.name;
            name.className = "import-name";

            const remove = document.createElement("button");
            remove.textContent = "×";
            remove.className = "entry-delete";

            remove.onclick = function() {
                entry.removed = true;
                row.remove();
            };

            checkbox.onchange = function() {
                entry.completed = checkbox.checked;
            };

            name.oninput = function() {
                entry.name = name.value;
            };

            row.append(checkbox, name, remove);
            list.appendChild(row);
        });

        const actions = document.createElement("div");
        actions.className = "import-actions";

        const cancel = document.createElement("button");
        cancel.textContent = "Cancel";
        cancel.className = "back-button";

        cancel.onclick = function() {
            overlay.remove();
        };

        const save = document.createElement("button");
        save.textContent = "Add Entries";

        save.onclick = function() {

            const validEntries = entries.filter(
                entry => !entry.removed && entry.name.trim()
            );

            validEntries.forEach(entry => {

                currentCategory.entries.push({
                    id: Date.now() + Math.random(),
                    name: entry.name.trim(),
                    type: "checkbox",
                    completed: entry.completed
                });

            });

            saveTrackers();

            overlay.remove();

            displayEntries();

            alert(`${validEntries.length} entries imported!`);
        };

        actions.append(cancel, save);

        panel.append(
            heading,
            description,
            list,
            actions
        );

        overlay.appendChild(panel);
        document.body.appendChild(overlay);
    }


    // =====================================
    // START WEBSITE
    // =====================================

    button.addEventListener("click", addTracker);

  displayTrackers();
});
