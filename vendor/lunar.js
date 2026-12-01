/*!
 * 农历换算（1900-2099）· 本地内置版
 * 数据表来源：lunardate（基于 1988-2001 Fung F. Lee / Ricky Yeung 的农历数据，GPLv2）
 * 仅实现本应用需要的 Solar / Lunar 接口，避免依赖外部 CDN，保证离线可用。
 */
(function (global) {
  'use strict';

  var YEAR_INFOS = [
    0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260,
    0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
    0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255,
    0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
    0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40,
    0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
    0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0,
    0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
    0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4,
    0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
    0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5d0,
    0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0,
    0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570,
    0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
    0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4,
    0x0d250, 0x0d558, 0x0b540, 0x0b5a0, 0x195a6,
    0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a,
    0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
    0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50,
    0x06b58, 0x05ac0, 0x0ab60, 0x096d5, 0x092e0,
    0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552,
    0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
    0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9,
    0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
    0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60,
    0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
    0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0,
    0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
    0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577,
    0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
    0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0,
    0x168a6, 0x0ea50, 0x06aa0, 0x1a6c4, 0x0aae0,
    0x092e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0,
    0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
    0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6,
    0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
    0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50,
    0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
    0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0,
    0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252
  ];

  var MONTH_CN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
  var DAY_CN = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];
  var DIGITS = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  var BASE_UTC = Date.UTC(1900, 0, 31);
  var DAY_MS = 86400000;

  function leapMonth(info) { return info & 0xf; }
  function leapDays(info) { return (info & 0x10000) ? 30 : 29; }
  function monthDays(info, month) { return (info & (0x10000 >> month)) ? 30 : 29; }
  function yearDays(info) {
    var sum = 0;
    for (var m = 1; m <= 12; m++) sum += monthDays(info, m);
    var leap = leapMonth(info);
    if (leap) sum += leapDays(info);
    return sum;
  }
  var YEAR_DAYS = YEAR_INFOS.map(yearDays);

  function dateParts(y, m, d) {
    if (!(y >= 1900 && y <= 2100) || !(m >= 1 && m <= 12) || !(d >= 1 && d <= 31)) {
      throw new Error('date out of range');
    }
    return [y, m, d];
  }

  function Solar(y, m, d) {
    var p = dateParts(+y, +m, +d);
    this._y = p[0]; this._m = p[1]; this._d = p[2];
  }
  Solar.fromYmd = function (y, m, d) { return new Solar(y, m, d); };
  Solar.prototype.getYear = function () { return this._y; };
  Solar.prototype.getMonth = function () { return this._m; };
  Solar.prototype.getDay = function () { return this._d; };
  Solar.prototype.getLunar = function () { return solarToLunar(this._y, this._m, this._d); };

  function Lunar(y, m, d, isLeap) {
    this._y = +y; this._m = +m; this._d = +d; this._isLeap = !!isLeap;
  }
  Lunar.fromYmd = function (y, m, d) {
    return new Lunar(y, m < 0 ? -m : m, d, m < 0);
  };
  Lunar.prototype.getYear = function () { return this._y; };
  Lunar.prototype.getMonth = function () { return this._isLeap ? -this._m : this._m; };
  Lunar.prototype.getDay = function () { return this._d; };
  Lunar.prototype.isLeap = function () { return this._isLeap; };
  Lunar.prototype.getYearInChinese = function () {
    return String(this._y).split('').map(function (ch) { return DIGITS[+ch]; }).join('');
  };
  Lunar.prototype.getMonthInChinese = function () {
    return (this._isLeap ? '闰' : '') + MONTH_CN[this._m - 1];
  };
  Lunar.prototype.getDayInChinese = function () { return DAY_CN[this._d]; };
  Lunar.prototype.getSolar = function () {
    return lunarToSolar(this._y, this._m, this._d, this._isLeap);
  };

  function solarToLunar(y, m, d) {
    var utc = Date.UTC(y, m - 1, d);
    var offset = Math.round((utc - BASE_UTC) / DAY_MS);
    if (offset < 0) throw new Error('date before 1900-01-31');
    var idx = 0;
    while (idx < YEAR_DAYS.length && offset >= YEAR_DAYS[idx]) {
      offset -= YEAR_DAYS[idx];
      idx++;
    }
    if (idx >= YEAR_DAYS.length) throw new Error('date out of range');
    var info = YEAR_INFOS[idx];
    var year = 1900 + idx;
    var leap = leapMonth(info);
    var month = 1;
    var isLeap = false;
    for (; month <= 12; month++) {
      var md = monthDays(info, month);
      if (offset < md) break;
      offset -= md;
      if (leap === month) {
        var ld = leapDays(info);
        if (offset < ld) { isLeap = true; break; }
        offset -= ld;
      }
    }
    if (month > 12) throw new Error('invalid lunar date');
    return new Lunar(year, month, offset + 1, isLeap);
  }

  function lunarToSolar(y, m, d, isLeap) {
    if (!(y >= 1900 && y <= 2099)) throw new Error('lunar year out of range');
    var info = YEAR_INFOS[y - 1900];
    var offset = 0;
    for (var i = 1900; i < y; i++) offset += YEAR_DAYS[i - 1900];
    var leap = leapMonth(info);
    var found = false;
    for (var month = 1; month <= 12; month++) {
      var md = monthDays(info, month);
      if (!isLeap && month === m) {
        if (d < 1 || d > md) throw new Error('day out of range');
        offset += d - 1;
        found = true;
        break;
      }
      offset += md;
      if (leap === month) {
        var ld = leapDays(info);
        if (isLeap && month === m) {
          if (d < 1 || d > ld) throw new Error('day out of range');
          offset += d - 1;
          found = true;
          break;
        }
        offset += ld;
      }
    }
    if (!found) throw new Error('lunar month out of range');
    var date = new Date(BASE_UTC + offset * DAY_MS);
    return new Solar(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
  }

  global.Solar = Solar;
  global.Lunar = Lunar;
})(typeof window !== 'undefined' ? window : this);
