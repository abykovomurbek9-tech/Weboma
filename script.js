// ================= переменные =================
var unit = "C";     // сейчас выбраны цельсии
var data = null;    // сюда запишем ответ от API
var place = {       // по умолчанию Лима
  name: "Бишкек",
  lat: 42.8746,
  lon: 74.5698,
  tz: "Asia/Bishkek"
};
var timer = null;   // таймер для подсказок

// ================= иконки погоды =================
// части, из которых собираем иконки
var CLOUD = '<path d="M7 19a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5a4.8 4.8 0 0 1 .3 9.5z"/>';
var SUN = '<circle cx="12" cy="12" r="4.5"/><g stroke="#000" stroke-width="1.8" stroke-linecap="round"><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M19.4 4.6l-2.1 2.1M6.7 17.3l-2.1 2.1"/></g>';

var ICONS = {
  sun: SUN,
  part: '<circle cx="8" cy="8" r="3.2"/><g stroke="#000" stroke-width="1.5" stroke-linecap="round"><path d="M8 1.5v1.5M1.5 8H3M3.4 3.4l1 1M12.6 3.4l-1 1"/></g><g transform="translate(3 3) scale(.88)">' + CLOUD + '</g>',
  cloud: CLOUD,
  fog: '<g stroke="#000" stroke-width="2.2" stroke-linecap="round"><path d="M3 7h18M5 12h16M3 17h18M7 21h12"/></g>',
  rain: '<g transform="translate(0 -3)">' + CLOUD + '</g><g stroke="#000" stroke-width="1.8" stroke-linecap="round"><path d="M8 18l-1.5 4M12.5 18L11 22M17 18l-1.5 4"/></g>',
  snow: '<g transform="translate(0 -3)">' + CLOUD + '</g><circle cx="8" cy="19.5" r="1.4"/><circle cx="12.5" cy="21.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
  storm: '<g transform="translate(0 -3)">' + CLOUD + '</g><path d="M13 15l-4 5h3l-1 4 5-6h-3z"/>'
};

// делает готовую картинку нужного размера
function getIcon(name, size) {
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="#000">' + ICONS[name] + '</svg>';
}

// по коду погоды узнаем иконку и описание
function getWeather(code) {
  if (code == 0) return ["sun", "Ясно"];
  if (code == 1 || code == 2) return ["part", "Переменная облачность"];
  if (code == 3) return ["cloud", "Облачно"];
  if (code == 45 || code == 48) return ["fog", "Туман"];
  if (code >= 51 && code <= 57) return ["rain", "Морось"];
  if (code >= 61 && code <= 67) return ["rain", "Дождь"];
  if (code >= 71 && code <= 77) return ["snow", "Снег"];
  if (code >= 80 && code <= 82) return ["rain", "Ливень"];
  if (code >= 85 && code <= 86) return ["snow", "Снегопад"];
  if (code >= 95) return ["storm", "Гроза"];
  return ["cloud", "Облачно"];
}

// ================= маленькие помощники =================
// короткая запись document.getElementById
function $(id) {
  return document.getElementById(id);
}

// градусы: если выбраны фаренгейты, пересчитываем
function showTemp(t) {
  if (unit == "F") {
    t = t * 9 / 5 + 32;
  }
  return Math.round(t);
}

// из "2026-12-08T06:20" достаем "06:20"
function onlyTime(str) {
  return str.slice(11, 16);
}

// "06:30" превращаем в число 6.5
function toHours(str) {
  var parts = onlyTime(str).split(":");
  return Number(parts[0]) + Number(parts[1]) / 60;
}

// число 6.5 превращаем обратно в "06:30"
function toClock(h) {
  var hh = Math.floor(h);
  var mm = Math.round((h - hh) * 60);
  if (mm == 60) {
    hh = hh + 1;
    mm = 0;
  }
  var hhText = String(hh);
  var mmText = String(mm);
  if (hhText.length < 2) hhText = "0" + hhText;
  if (mmText.length < 2) mmText = "0" + mmText;
  return hhText + ":" + mmText;
}

// температура в любой момент дня (между двумя часами считаем середину)
function tempAt(list, hour) {
  var a = Math.min(23, Math.floor(hour));
  var b = Math.min(23, a + 1);
  var part = hour - a;
  return list[a] + (list[b] - list[a]) * part;
}

// проверка: только русские буквы, пробелы и дефис
function isRussian(text) {
  return /^[а-яА-ЯёЁ\s-]+$/.test(text);
}

// ================= запрос погоды =================
function loadWeather() {
  var url = "https://api.open-meteo.com/v1/forecast" +
    "?latitude=" + place.lat +
    "&longitude=" + place.lon +
    "&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,visibility" +
    "&hourly=temperature_2m,weather_code" +
    "&daily=sunrise,sunset" +
    "&timezone=auto&forecast_days=1";

  fetch(url)
    .then(function (answer) {
      return answer.json();
    })
    .then(function (json) {
      data = json;
      place.tz = json.timezone;
      draw();
    })
    .catch(function () {
      $("desc").textContent = "Ошибка загрузки данных";
    });
}

// ================= показываем данные на странице =================
function draw() {
  var now = data.current;
  var weather = getWeather(now.weather_code);

  $("bigIcon").innerHTML = getIcon(weather[0], 96);
  $("temp").textContent = showTemp(now.temperature_2m) + "°" + unit;
  $("desc").textContent = weather[1];
  $("city").textContent = place.name;
  $("hum").textContent = now.relative_humidity_2m + "%";
  $("wind").textContent = Math.round(now.wind_speed_10m) + " км/ч";
  $("vis").textContent = Math.round(now.visibility / 1000) + " км";

  var sunrise = data.daily.sunrise[0];
  var sunset = data.daily.sunset[0];
  $("sunrise").textContent = onlyTime(sunrise);
  $("sunset").textContent = onlyTime(sunset);

  // полдень = середина между рассветом и закатом
  var noon = (toHours(sunrise) + toHours(sunset)) / 2;
  $("noon").textContent = toClock(noon);

  drawChart(toHours(sunrise));
  updateTime();
}

// ================= график =================
function drawChart(sunriseHour) {
  // в какие часы ставим точки
  var hours = [0, sunriseHour, 10, 12, 15.5, 21, 23];
  var temps = data.hourly.temperature_2m;
  var codes = data.hourly.weather_code;

  // температура для каждой точки
  var values = [];
  for (var i = 0; i < hours.length; i++) {
    values.push(tempAt(temps, hours[i]));
  }

  var min = Math.min.apply(null, values);
  var max = Math.max.apply(null, values);
  if (max == min) {
    max = min + 1; // чтобы не делить на ноль
  }

  // координаты точек на графике
  var points = [];
  for (var i = 0; i < values.length; i++) {
    var x = (i + 0.5) * (460 / 7);
    var y = 150 - ((values[i] - min) / (max - min)) * 110;
    points.push({ x: x, y: y });
  }

  // линия: от точки к точке плавной кривой
  var path = "M" + (points[0].x - 30) + "," + points[0].y;
  path += " L" + points[0].x + "," + points[0].y;
  for (var i = 1; i < points.length; i++) {
    var a = points[i - 1];
    var b = points[i];
    var middle = (a.x + b.x) / 2;
    path += " C" + middle + "," + a.y + " " + middle + "," + b.y + " " + b.x + "," + b.y;
  }
  var last = points[points.length - 1];
  path += " L" + (last.x + 30) + "," + last.y;

  var svg = '<path d="' + path + '" fill="none" stroke="#555" stroke-width="1"/>';

  // точки и цифры над ними
  for (var i = 0; i < points.length; i++) {
    svg += '<circle cx="' + points[i].x + '" cy="' + points[i].y + '" r="4.5"/>';
    svg += '<text x="' + points[i].x + '" y="' + (points[i].y - 11) + '" font-size="14" text-anchor="middle">' + showTemp(values[i]) + '°</text>';
  }
  $("chart").innerHTML = svg;

  // подписи под графиком: иконка и время
  var labels = "";
  for (var i = 0; i < hours.length; i++) {
    var hourIndex = Math.min(23, Math.round(hours[i]));
    var icon = getWeather(codes[hourIndex])[0];
    labels += "<div>" + getIcon(icon, 30) + toClock(hours[i]) + "</div>";
  }
  $("labels").innerHTML = labels;
}

// ================= время в городе =================
function updateTime() {
  var text = new Date().toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: place.tz
  });
  $("time").textContent = text;
}

setInterval(updateTime, 1000);              // время каждую секунду
setInterval(loadWeather, 10 * 60 * 1000);   // погода раз в 10 минут

// ================= кнопки °C и °F =================
$("btnC").onclick = function () {
  unit = "C";
  $("btnC").className = "on";
  $("btnF").className = "";
  if (data) draw();
};

$("btnF").onclick = function () {
  unit = "F";
  $("btnF").className = "on";
  $("btnC").className = "";
  if (data) draw();
};

// ================= поиск города =================
// ищем город по названию
function searchCity(name) {
  var url = "https://geocoding-api.open-meteo.com/v1/search?name=" +
    encodeURIComponent(name) + "&count=5&language=ru";

  return fetch(url)
    .then(function (answer) {
      return answer.json();
    })
    .then(function (json) {
      return json.results || [];
    });
}

// выбрали город - грузим для него погоду
function chooseCity(city) {
  place.name = city.name;
  place.lat = city.latitude;
  place.lon = city.longitude;
  place.tz = city.timezone || place.tz;

  $("sug").hidden = true;
  $("search").value = "";
  $("error").style.display = "none";
  loadWeather();
}

// нажали Enter в поиске
$("form").onsubmit = function (e) {
  e.preventDefault(); // чтобы страница не перезагружалась

  var text = $("search").value.trim();
  if (text == "") return;

  // если есть не русские буквы - показываем ошибку
  if (!isRussian(text)) {
    $("error").textContent = "Пишите русскими буквами";
    $("error").style.display = "block";
    return;
  }

  searchCity(text).then(function (cities) {
    if (cities.length > 0) {
      chooseCity(cities[0]);
    } else {
      $("error").textContent = "Город не найден";
      $("error").style.display = "block";
    }
  });
};

// подсказки пока печатаем
$("search").oninput = function () {
  clearTimeout(timer);
  var text = $("search").value.trim();

  // для английских букв и коротких слов подсказки не показываем
  if (text.length < 2 || !isRussian(text)) {
    $("sug").hidden = true;
    return;
  }

  // ждем 300мс после последней буквы, чтобы не слать запрос на каждую
  timer = setTimeout(function () {
    searchCity(text).then(function (cities) {
      $("sug").innerHTML = "";

      for (var i = 0; i < cities.length; i++) {
        var item = document.createElement("div");
        var c = cities[i];
        item.textContent = [c.name, c.admin1, c.country].filter(Boolean).join(", ");
        item.onclick = (function (city) {
          return function () {
            chooseCity(city);
          };
        })(c);
        $("sug").appendChild(item);
      }

      $("sug").hidden = cities.length == 0;
    });
  }, 300);
};

// клик мимо списка - прячем его
document.onclick = function (e) {
  if (!$("sug").contains(e.target)) {
    $("sug").hidden = true;
  }
};

// ================= старт =================
loadWeather();