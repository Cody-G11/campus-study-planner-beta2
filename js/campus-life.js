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

  var mapViewport = document.getElementById("brayden-map-viewport");
  var mapCanvas = document.getElementById("brayden-map-canvas");
  var mapState = { scale: 1.15, x: 0, y: 0, dragging: false, pointerId: null, startX: 0, startY: 0 };

  function clampMapPosition() {
    if (!mapViewport) {
      return;
    }
    var width = mapViewport.clientWidth;
    var height = mapViewport.clientHeight;
    var minX = Math.min(0, width - width * mapState.scale);
    var minY = Math.min(0, height - height * mapState.scale);
    mapState.x = Math.max(minX, Math.min(0, mapState.x));
    mapState.y = Math.max(minY, Math.min(0, mapState.y));
  }

  function renderMap() {
    if (!mapCanvas) {
      return;
    }
    clampMapPosition();
    mapCanvas.style.transform = "translate(" + mapState.x + "px, " + mapState.y + "px) scale(" + mapState.scale + ")";
  }

  function zoomMap(nextScale, originX, originY) {
    if (!mapViewport) {
      return;
    }
    var oldScale = mapState.scale;
    var scale = Math.max(1, Math.min(3, nextScale));
    var focusX = typeof originX === "number" ? originX : mapViewport.clientWidth / 2;
    var focusY = typeof originY === "number" ? originY : mapViewport.clientHeight / 2;
    mapState.x = focusX - (focusX - mapState.x) * (scale / oldScale);
    mapState.y = focusY - (focusY - mapState.y) * (scale / oldScale);
    mapState.scale = scale;
    renderMap();
  }

  function resetMap() {
    mapState.scale = 1.15;
    mapState.x = mapViewport ? -(mapViewport.clientWidth * 0.15) / 2 : 0;
    mapState.y = mapViewport ? -(mapViewport.clientHeight * 0.15) / 2 : 0;
    renderMap();
  }

  function focusMapLocation(key) {
    if (!mapViewport || !mapCanvas) {
      return;
    }
    var marker = mapCanvas.querySelector(".brayden-map-marker--" + key);
    if (!marker) {
      return;
    }
    var left = parseFloat(window.getComputedStyle(marker).left);
    var top = parseFloat(window.getComputedStyle(marker).top);
    mapState.scale = 1.8;
    mapState.x = mapViewport.clientWidth / 2 - left * mapState.scale;
    mapState.y = mapViewport.clientHeight / 2 - top * mapState.scale;
    renderMap();
  }

  if (mapViewport) {
    mapViewport.addEventListener("pointerdown", function (event) {
      if (event.target.closest("button")) {
        return;
      }
      mapState.dragging = true;
      mapState.pointerId = event.pointerId;
      mapState.startX = event.clientX - mapState.x;
      mapState.startY = event.clientY - mapState.y;
      mapViewport.setPointerCapture(event.pointerId);
      mapViewport.classList.add("brayden-is-dragging");
    });

    mapViewport.addEventListener("pointermove", function (event) {
      if (!mapState.dragging || event.pointerId !== mapState.pointerId) {
        return;
      }
      mapState.x = event.clientX - mapState.startX;
      mapState.y = event.clientY - mapState.startY;
      renderMap();
    });

    function endMapDrag(event) {
      if (event.pointerId !== mapState.pointerId) {
        return;
      }
      mapState.dragging = false;
      mapState.pointerId = null;
      mapViewport.classList.remove("brayden-is-dragging");
    }

    mapViewport.addEventListener("pointerup", endMapDrag);
    mapViewport.addEventListener("pointercancel", endMapDrag);

    mapViewport.addEventListener("wheel", function (event) {
      event.preventDefault();
      var bounds = mapViewport.getBoundingClientRect();
      zoomMap(mapState.scale + (event.deltaY < 0 ? 0.2 : -0.2), event.clientX - bounds.left, event.clientY - bounds.top);
    }, { passive: false });

    mapViewport.addEventListener("keydown", function (event) {
      var step = 30;
      if (event.key === "+" || event.key === "=") {
        zoomMap(mapState.scale + 0.2);
      } else if (event.key === "-" || event.key === "_") {
        zoomMap(mapState.scale - 0.2);
      } else if (event.key === "0") {
        resetMap();
      } else if (event.key === "ArrowLeft") {
        mapState.x += step;
      } else if (event.key === "ArrowRight") {
        mapState.x -= step;
      } else if (event.key === "ArrowUp") {
        mapState.y += step;
      } else if (event.key === "ArrowDown") {
        mapState.y -= step;
      } else {
        return;
      }
      event.preventDefault();
      renderMap();
    });
  }

  document.querySelectorAll("[data-map-action]").forEach(function (button) {
    button.addEventListener("click", function () {
      if (button.dataset.mapAction === "zoom-in") {
        zoomMap(mapState.scale + 0.25);
      } else if (button.dataset.mapAction === "zoom-out") {
        zoomMap(mapState.scale - 0.25);
      } else {
        resetMap();
      }
    });
  });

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
      document.querySelectorAll(".brayden-map-marker[data-location]").forEach(function (marker) {
        marker.setAttribute("aria-pressed", String(marker.dataset.location === button.dataset.location));
      });
      focusMapLocation(button.dataset.location);
    });
  });

  window.addEventListener("resize", renderMap);

  resetMap();
  renderSavedItems();
})();
