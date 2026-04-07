const WEATHER_API_KEY = "153f9bce32a042e8be424812260704";
const WEATHER_API_BASE_URL = "https://api.weatherapi.com/v1";
const DEGREE = "\u00B0";

const $ = (id) => document.getElementById(id);
const searchForm = $("searchForm");
const cityInput = $("cityInput");
const locationButton = $("locationButton");
const loadingOverlay = $("loadingOverlay");
const forecastRow = $("forecastRow");
const statusText = $("statusText");
const unitButtons = document.querySelectorAll(".unit-button");

const elements = Object.fromEntries(
  [
    "locationName",
    "heroDate",
    "currentIcon",
    "currentTemp",
    "conditionText",
    "conditionDescription",
    "feelsLikeValue",
    "humidityValue",
    "windValue",
    "sunriseValue",
    "sunsetValue",
    "todayHigh",
    "todayLow",
    "todayPhrase"
  ].map((id) => [id, $(id)])
);

const appState = {
  unit: "C",
  weather: null
};

function showLoading(isLoading) {
  loadingOverlay.hidden = !isLoading;
}

function setStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.style.color = isError ? "#ffe4e6" : "";
}

function hasApiKey() {
  return WEATHER_API_KEY && WEATHER_API_KEY !== "YOUR_WEATHERAPI_KEY";
}

function isMissing(value) {
  return value === undefined || value === null;
}

function formatTemperature(celsiusValue, fahrenheitValue) {
  if (isMissing(celsiusValue)) {
    return "--";
  }

  const value = appState.unit === "F" ? fahrenheitValue : celsiusValue;
  return `${Math.round(value)}${DEGREE}${appState.unit}`;
}

function formatWind(kphValue, mphValue) {
  if (isMissing(kphValue)) {
    return "--";
  }

  return appState.unit === "F"
    ? `${mphValue.toFixed(1)} mph`
    : `${kphValue.toFixed(1)} km/h`;
}

function getTheme(conditionText, isDay) {
  const condition = conditionText.toLowerCase();

  if (condition.includes("thunder")) {
    return "theme-storm";
  }
  if (
    condition.includes("rain") ||
    condition.includes("drizzle") ||
    condition.includes("shower")
  ) {
    return "theme-rain";
  }
  if (condition.includes("snow") || condition.includes("sleet") || condition.includes("ice")) {
    return "theme-snow";
  }
  if (
    condition.includes("cloud") ||
    condition.includes("mist") ||
    condition.includes("fog") ||
    condition.includes("overcast")
  ) {
    return "theme-clouds";
  }
  if (!isDay) {
    return "theme-night";
  }
  return "theme-clear";
}

function formatLocalDateTime(localtime) {
  const safeDate = new Date(localtime.replace(" ", "T"));

  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(safeDate);
}

function formatDate(dateText, options) {
  const safeDate = new Date(`${dateText}T12:00:00`);
  return new Intl.DateTimeFormat("en-US", options).format(safeDate);
}

function ensureHttpsIconUrl(iconPath) {
  if (!iconPath) {
    return "";
  }

  if (iconPath.startsWith("//")) {
    return `https:${iconPath}`;
  }

  return iconPath;
}

async function fetchJson(url) {
  const response = await fetch(url);
  const data = await response.json().catch(() => null);

  if (!response.ok || (data && data.error)) {
    const message =
      data && data.error && data.error.message
        ? data.error.message
        : "Unable to connect to the weather service right now.";

    throw new Error(message);
  }

  return data;
}

async function fetchWeather(query) {
  if (!hasApiKey()) {
    throw new Error("Add your WeatherAPI key in script.js to load live weather.");
  }

  const url =
    `${WEATHER_API_BASE_URL}/forecast.json?key=${encodeURIComponent(WEATHER_API_KEY)}` +
    `&q=${encodeURIComponent(query)}&days=5&aqi=no&alerts=no`;

  return fetchJson(url);
}

function getLocationName(location) {
  return [location.name, location.region || location.country].filter(Boolean).join(", ");
}

function createWeatherState(data) {
  const { location, current, forecast } = data;
  const today = forecast.forecastday[0];
  const theme = getTheme(current.condition.text, current.is_day === 1);

  return {
    locationName: getLocationName(location),
    updatedAt: location.localtime,
    timezoneName: location.tz_id,
    current: {
      tempC: current.temp_c,
      tempF: current.temp_f,
      humidity: current.humidity,
      feelsLikeC: current.feelslike_c,
      feelsLikeF: current.feelslike_f,
      windKph: current.wind_kph,
      windMph: current.wind_mph,
      condition: current.condition.text,
      description: `Live weather summary for ${location.name}.`,
      iconUrl: ensureHttpsIconUrl(current.condition.icon),
      sunrise: today.astro.sunrise,
      sunset: today.astro.sunset,
      theme
    },
    daily: forecast.forecastday.map((day, index) => ({
      isToday: index === 0,
      date: day.date,
      maxC: day.day.maxtemp_c,
      maxF: day.day.maxtemp_f,
      minC: day.day.mintemp_c,
      minF: day.day.mintemp_f,
      condition: day.day.condition.text,
      iconUrl: ensureHttpsIconUrl(day.day.condition.icon)
    }))
  };
}

function renderForecast(dailyWeather) {
  forecastRow.classList.remove("is-ready");

  forecastRow.innerHTML = dailyWeather
    .map((day) => {
      const dayLabel = day.isToday
        ? "Today"
        : formatDate(day.date, { weekday: "long" });
      const dateLabel = formatDate(day.date, {
        weekday: "short",
        month: "short",
        day: "numeric"
      });

      return `
        <article class="forecast-card ${day.isToday ? "is-today" : ""}">
          <div>
            <p class="forecast-day">${dayLabel}</p>
            <p class="forecast-date">${dateLabel}</p>
          </div>
          <div class="condition-icon" aria-hidden="true">
            <img src="${day.iconUrl}" alt="" loading="lazy" />
          </div>
          <div>
            <p class="forecast-temp">
              <strong>${formatTemperature(day.maxC, day.maxF)}</strong>
              <span>${formatTemperature(day.minC, day.minF)}</span>
            </p>
            <p class="forecast-desc">${day.condition}</p>
          </div>
        </article>
      `;
    })
    .join("");

  requestAnimationFrame(() => {
    forecastRow.classList.add("is-ready");
  });
}

function renderWeather() {
  if (!appState.weather) {
    return;
  }

  const { current, daily, locationName, updatedAt, timezoneName } = appState.weather;
  const today = daily[0];

  document.body.className = current.theme;
  elements.locationName.textContent = locationName;
  elements.heroDate.textContent = `${formatLocalDateTime(updatedAt)} | ${timezoneName}`;
  elements.currentIcon.innerHTML = `<img src="${current.iconUrl}" alt="${current.condition}" />`;
  elements.currentTemp.textContent = formatTemperature(current.tempC, current.tempF);
  elements.conditionText.textContent = current.condition;
  elements.conditionDescription.textContent = current.description;
  elements.feelsLikeValue.textContent = formatTemperature(current.feelsLikeC, current.feelsLikeF);
  elements.humidityValue.textContent = `${current.humidity}%`;
  elements.windValue.textContent = formatWind(current.windKph, current.windMph);
  elements.sunriseValue.textContent = current.sunrise;
  elements.sunsetValue.textContent = current.sunset;
  elements.todayHigh.textContent = formatTemperature(today.maxC, today.maxF);
  elements.todayLow.textContent = formatTemperature(today.minC, today.minF);
  elements.todayPhrase.textContent = `${today.condition} conditions expected across the day.`;

  renderForecast(daily);
}

async function loadWeather(query, statusMessage) {
  try {
    showLoading(true);
    setStatus(statusMessage);

    const weatherData = await fetchWeather(query);
    appState.weather = createWeatherState(weatherData);
    renderWeather();
    setStatus(`Showing forecast for ${appState.weather.locationName}`);
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    showLoading(false);
  }
}

function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported in this browser."));
      return;
    }

    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    });
  });
}

async function loadWeatherByLocation() {
  try {
    showLoading(true);
    setStatus("Detecting your location...");

    const position = await getCurrentPosition();
    await loadWeather(
      `${position.coords.latitude},${position.coords.longitude}`,
      "Detecting your location..."
    );
  } catch (error) {
    const message =
      error.code === 1
        ? "Location permission was blocked. Search for a city instead."
        : error.message || "Could not detect your location right now.";

    setStatus(message, true);
  } finally {
    showLoading(false);
  }
}

function updateUnitButtons(activeButton) {
  unitButtons.forEach((button) => {
    button.classList.toggle("is-active", button === activeButton);
  });
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();

  if (!city) {
    setStatus("Enter a city name to search.", true);
    cityInput.focus();
    return;
  }

  loadWeather(city, "Searching city...");
});

locationButton.addEventListener("click", () => {
  loadWeatherByLocation();
});

unitButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (appState.unit === button.dataset.unit) {
      return;
    }

    appState.unit = button.dataset.unit;
    updateUnitButtons(button);
    renderWeather();
  });
});

if (hasApiKey()) {
  loadWeather("New Delhi", "Loading latest forecast...");
} else {
  showLoading(false);
  setStatus("Add your WeatherAPI key in script.js, then refresh.", true);
}
