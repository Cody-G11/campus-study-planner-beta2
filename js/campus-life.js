(function () {
  "use strict";

  var storageKey = "brayden-campus-life-items";
  var classList = document.getElementById("brayden-class-list");
  var eventList = document.getElementById("brayden-event-list");
  var dialog = document.getElementById("brayden-add-dialog");
  var form = document.getElementById("brayden-add-form");
  var status = document.getElementById("brayden-status");

  function readItems() {
    try {
      var saved = JSON.parse(window.localStorage.getItem(storageKey));
      return Array.isArray(saved) ? saved : [];
    } catch (error) {
      return [];
    }
  }

  function saveItems(items) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(items));
    } catch (error) {
      if (status) {
        status.textContent = "The item was added for this visit, but this browser could not save it for later.";
      }
    }
  }

  function makeCard(item) {
    var article = document.createElement("article");
    article.className = "brayden-info-card brayden-custom-card";
    article.dataset.itemId = item.id;

    var icon = document.createElement("div");
    icon.className = item.kind === "class"
      ? "brayden-card-icon brayden-card-icon--red"
      : "brayden-date-card";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = item.kind === "class" ? "NEW" : "EVENT";

    var copy = document.createElement("div");
    copy.className = "brayden-card-copy";
    var heading = document.createElement("h3");
    heading.textContent = item.title;
    var time = document.createElement("p");
    time.textContent = item.time;
    var location = document.createElement("p");
    location.className = "brayden-card-meta";
    location.textContent = item.location;

    var remove = document.createElement("button");
    remove.className = "brayden-remove-button";
    remove.type = "button";
    remove.dataset.removeId = item.id;
    remove.setAttribute("aria-label", "Remove " + item.title);
    remove.textContent = "×";

    copy.append(heading, time, location);
    article.append(icon, copy, remove);
    return article;
  }

  function renderSavedItems() {
    if (!classList || !eventList) {
      return;
    }
    readItems().forEach(function (item) {
      var target = item.kind === "class" ? classList : eventList;
      target.appendChild(makeCard(item));
    });
  }

  function openDialog(kind) {
    if (!dialog || !form) {
      return;
    }
    form.reset();
    document.getElementById("brayden-item-kind").value = kind;
    document.getElementById("brayden-dialog-title").textContent = kind === "class" ? "Add a class" : "Add a campus event";
    document.getElementById("brayden-dialog-kicker").textContent = kind === "class" ? "Academic schedule" : "Around campus";
    document.getElementById("brayden-time-label").textContent = kind === "class" ? "Days and time" : "Date and time";
    dialog.showModal();
    document.getElementById("brayden-item-title").focus();
  }

  document.querySelectorAll("[data-add-kind]").forEach(function (button) {
    button.addEventListener("click", function () {
      openDialog(button.dataset.addKind);
    });
  });

  document.querySelectorAll("[data-close-dialog]").forEach(function (button) {
    button.addEventListener("click", function () {
      if (dialog) {
        dialog.close();
      }
    });
  });

  if (dialog) {
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) {
        dialog.close();
      }
    });
  }

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) {
        return;
      }
      var formData = new FormData(form);
      var item = {
        id: String(Date.now()),
        kind: String(formData.get("kind")),
        title: String(formData.get("title")).trim(),
        time: String(formData.get("time")).trim(),
        location: String(formData.get("location")).trim()
      };
      var items = readItems();
      items.push(item);
      saveItems(items);
      var target = item.kind === "class" ? classList : eventList;
      target.appendChild(makeCard(item));
      dialog.close();
      status.textContent = item.title + " was added and saved in this browser.";
    });
  }

  document.addEventListener("click", function (event) {
    var button = event.target.closest("[data-remove-id]");
    if (!button) {
      return;
    }
    var id = button.dataset.removeId;
    var items = readItems().filter(function (item) {
      return item.id !== id;
    });
    saveItems(items);
    var card = button.closest(".brayden-custom-card");
    var title = card.querySelector("h3").textContent;
    card.remove();
    if (status) {
      status.textContent = title + " was removed.";
    }
  });

  var locationData = {
    library: {
      name: "University Library",
      address: "18th Street and Boston Avenue",
      hours: "Open daily; extended hours during finals",
      access: "Accessible entrances, elevators, and study spaces are available."
    },
    union: {
      name: "Student Union Building",
      address: "15th Street and Akron Avenue",
      hours: "Open Monday through Sunday; service hours vary",
      access: "Automatic entrances, elevators, and accessible restrooms are available."
    },
    engineering: {
      name: "Engineering Key",
      address: "Boston Avenue between 8th and 9th Streets",
      hours: "Buildings are generally open during class and laboratory hours",
      access: "Accessible paths connect the engineering buildings and nearby parking."
    },
    wellness: {
      name: "Student Wellness Center",
      address: "1003 Flint Avenue",
      hours: "Weekday appointments and selected after-hours services",
      access: "Accessible parking, entrances, exam rooms, and restrooms are available."
    }
  };

  document.querySelectorAll("[data-location]").forEach(function (button) {
    button.addEventListener("click", function () {
      var details = locationData[button.dataset.location];
      if (!details) {
        return;
      }
      document.querySelectorAll("[data-location]").forEach(function (otherButton) {
        otherButton.setAttribute("aria-pressed", String(otherButton === button));
      });
      document.getElementById("brayden-location-name").textContent = details.name;
      document.getElementById("brayden-location-address").textContent = details.address;
      document.getElementById("brayden-location-hours").textContent = details.hours;
      document.getElementById("brayden-location-access").textContent = details.access;
    });
  });

  renderSavedItems();
})();
