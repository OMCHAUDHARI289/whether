# Weather App JavaScript Explanation

This file explains the logic inside [script.js](/c:/Users/Shree/AndroidStudioProjects/GeoAlert3/whether/script.js) in simple language.

## 1. Main Purpose

The JavaScript file connects the UI with the weather API.

It does four main jobs:

1. Reads user actions like search, location click, and unit toggle.
2. Fetches weather data from WeatherAPI.
3. Converts API data into a clean format for the app.
4. Updates the HTML with current weather and 5-day forecast data.

## 2. API Setup

At the top of the file:

```js
const WEATHER_API_KEY = "153f9bce32a042e8be424812260704";
const WEATHER_API_BASE_URL = "https://api.weatherapi.com/v1";
const DEGREE = "\u00B0";
```

- `WEATHER_API_KEY` stores the API key.
- `WEATHER_API_BASE_URL` stores the base URL of the weather service.
- `DEGREE` stores the degree symbol used for temperature display.

## 3. DOM Selection

This part selects HTML elements so JavaScript can update them later.

```js
const $ = (id) => document.getElementById(id);
```

This is a shortcut function. Instead of writing `document.getElementById()` again and again, the code uses `$()`.

Examples:

- `searchForm` is the search form.
- `cityInput` is the city input field.
- `locationButton` is the button for current location.
- `forecastRow` is where the forecast cards are inserted.
- `elements` groups all weather-related UI elements in one object.

This makes the file shorter and easier to maintain.

## 4. App State

```js
const appState = {
  unit: "C",
  weather: null
};
```

This object stores the current state of the app:

- `unit` keeps track of whether the app is showing Celsius or Fahrenheit.
- `weather` stores the latest weather data after it is fetched.

This helps the app re-render data without calling the API again when the user changes units.

## 5. Small Helper Functions

These functions handle repeated small tasks.

### `showLoading(isLoading)`

Shows or hides the loading overlay.

### `setStatus(message, isError = false)`

Displays a message in the status area.

- Normal message for loading/success
- Red-ish message for errors

### `hasApiKey()`

Checks if the API key exists.

### `isMissing(value)`

Returns `true` if a value is `null` or `undefined`.

### `formatTemperature(celsiusValue, fahrenheitValue)`

Returns temperature based on the selected unit.

Example:

- `28°C`
- `82°F`

### `formatWind(kphValue, mphValue)`

Returns wind speed based on the selected unit.

### `formatLocalDateTime(localtime)`

Converts the local time string from the API into a readable format.

### `formatDate(dateText, options)`

Reusable date formatter used for forecast labels.

### `ensureHttpsIconUrl(iconPath)`

WeatherAPI returns icon paths that may start with `//`.
This function converts them into a full HTTPS URL.

## 6. Theme Logic

### `getTheme(conditionText, isDay)`

This function decides which background theme should be used.

Examples:

- rain-related words -> `theme-rain`
- snow-related words -> `theme-snow`
- cloud/fog words -> `theme-clouds`
- night clear sky -> `theme-night`
- otherwise -> `theme-clear`

The selected theme is applied to the `<body>` element:

```js
document.body.className = current.theme;
```

That is how the app changes its background style based on weather.

## 7. API Call Functions

### `fetchJson(url)`

This is the generic fetch function.

It:

1. Calls the API using `fetch()`
2. Converts the response to JSON
3. Checks for request errors
4. Throws a readable error message if something goes wrong

This keeps API error handling in one place.

### `fetchWeather(query)`

This builds the WeatherAPI request URL.

Example request:

```txt
https://api.weatherapi.com/v1/forecast.json?key=API_KEY&q=Pune&days=5&aqi=no&alerts=no
```

The `query` can be:

- a city name like `Pune`
- coordinates like `18.52,73.85`

## 8. Preparing Data for the UI

### `getLocationName(location)`

Builds a clean location label such as:

- `Pune, Maharashtra`
- `London, England`

### `createWeatherState(data)`

This is one of the most important functions in the file.

It takes the raw WeatherAPI response and converts it into a simpler structure that the UI can use easily.

It creates:

- `locationName`
- `updatedAt`
- `timezoneName`
- `current`
- `daily`

Inside `current`, the app stores:

- temperature
- humidity
- feels like
- wind
- condition
- icon
- sunrise
- sunset
- theme

Inside `daily`, it stores one object for each forecast day.

This makes rendering much cleaner because the UI does not need to work directly with the full API response.

## 9. Rendering Forecast Cards

### `renderForecast(dailyWeather)`

This function builds the 5-day forecast cards using template literals.

It:

1. Clears old forecast cards
2. Loops through daily forecast data
3. Creates HTML for each card
4. Inserts the HTML into `forecastRow`
5. Adds animation by applying the `is-ready` class

The first day is marked as:

```js
day.isToday ? "is-today" : ""
```

That is how today’s forecast gets highlighted.

## 10. Rendering Current Weather

### `renderWeather()`

This function updates the whole UI using the latest weather data stored in `appState.weather`.

It updates:

- location name
- date/time
- current icon
- current temperature
- condition text
- feels like
- humidity
- wind speed
- sunrise
- sunset
- today’s high/low
- today summary

At the end, it also calls:

```js
renderForecast(daily);
```

So the current weather and the forecast are refreshed together.

## 11. Loading Weather

### `loadWeather(query, statusMessage)`

This is the main weather-loading function.

It:

1. Shows the loader
2. Shows a temporary status message
3. Calls the API
4. Converts the data using `createWeatherState()`
5. Renders the UI
6. Handles errors
7. Hides the loader

This is the main flow of the app.

## 12. Getting User Location

### `getCurrentPosition()`

This wraps the browser geolocation API inside a Promise.

That allows the code to use:

```js
await getCurrentPosition();
```

instead of callback-based code.

### `loadWeatherByLocation()`

This function:

1. Gets the user’s latitude and longitude
2. Builds a coordinate query
3. Calls `loadWeather()`
4. Shows a helpful message if location access is blocked

## 13. Event Listeners

The last part of the file listens for user actions.

### Search form

```js
searchForm.addEventListener("submit", ...)
```

When the user searches:

- the default form refresh is prevented
- city input is validated
- weather is loaded for that city

### Location button

```js
locationButton.addEventListener("click", ...)
```

When clicked, the app fetches weather using the device location.

### Unit buttons

```js
unitButtons.forEach(...)
```

When the user changes between `°C` and `°F`:

- app state is updated
- active button style is updated
- weather values are re-rendered

No new API call is needed for unit switching because both Celsius and Fahrenheit values are already stored.

## 14. Initial Load

At the bottom:

```js
if (hasApiKey()) {
  loadWeather("New Delhi", "Loading latest forecast...");
} else {
  showLoading(false);
  setStatus("Add your WeatherAPI key in script.js, then refresh.", true);
}
```

This means:

- if the API key exists, the app loads default weather for `New Delhi`
- if the key is missing, the app shows a helpful error message

## 15. Short Flow Summary

The full JavaScript flow is:

1. Page loads
2. Default city weather is fetched
3. API data is cleaned by `createWeatherState()`
4. UI is updated by `renderWeather()`
5. User can search, use location, or switch units
6. UI updates without changing the design

## 16. Important Functions to Explain in Viva or Presentation

If you want to explain the file quickly, focus on these functions:

1. `fetchWeather()` -> gets data from API
2. `createWeatherState()` -> converts raw API data into app-friendly data
3. `renderWeather()` -> updates current weather UI
4. `renderForecast()` -> creates forecast cards
5. `loadWeather()` -> controls loading, success, and error flow
6. `loadWeatherByLocation()` -> handles geolocation

## 17. One-Line Explanation

You can explain the JavaScript in one line like this:

`script.js` handles user input, fetches weather data from WeatherAPI, stores it in app state, and renders both current weather and forecast dynamically on the page.
