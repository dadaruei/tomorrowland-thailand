// Tomorrowland Thailand 2026 — Google Sheets -> GitHub Pages JSON
// 只讀取「網站行程資料」，保留原本 JSON 格式，擴充 L～Q 六個選填欄位。
const SPREADSHEET_ID = '1p6SNy7zpJmdPjVZkHhGmpgCaLRTGewEqQOj3MS4_Anw';
const SHEET_NAME = '網站行程資料';
const TIMEZONE = 'Asia/Bangkok';
function doGet() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) throw new Error('找不到分頁：' + SHEET_NAME);
    const rows = sheet.getDataRange().getDisplayValues();
    if (!rows.length) throw new Error('網站行程資料沒有標題列');
    const headers = rows.shift().map(x => String(x).trim());
    const expected = ['date','start_time','end_time','title','location','description','category','status','map_url','day','sort_order'];
    if (expected.some((h, i) => headers[i] !== h)) throw new Error('網站行程資料的 A～K 欄標題不符合預期');
    const optional = ['sub_tags','card_summary','local_name','local_address','contact_phone','booking_ref'];
    const optionalIndexes = Object.fromEntries(optional.map(h => [h, headers.indexOf(h)]));
    const dayMap = new Map();
    rows.forEach((r, index) => {
      const [date,start,end,title,location,description,category,status,mapUrl,day,sortOrder] = r;
      if (!/^2026-12-\d{2}$/.test(date || '') || !String(title || '').trim()) return;
      if (!dayMap.has(date)) dayMap.set(date, {date,city:'泰國',theme:day || '',events:[]});
      const event = {
        time: [start,end].filter(Boolean).join('–') || '時間待確認',
        title: String(title || '').trim(), location: String(location || '').trim(), note: String(description || '').trim(),
        type: String(category || '').trim(), status: String(status || '').trim() === '已確認' ? 'confirmed' : 'verify',
        map_url: String(mapUrl || '').trim(), _start: String(start || '').trim(), _sort: Number(sortOrder) || 9999, _row: index
      };
      optional.forEach(h => { const i = optionalIndexes[h]; event[h] = i >= 0 ? String(r[i] || '').trim() : ''; });
      dayMap.get(date).events.push(event);
    });
    const days = Array.from(dayMap.values()).sort((a,b) => a.date.localeCompare(b.date));
    days.forEach(d => {
      d.events.sort((a,b) => a._sort-b._sort || a._start.localeCompare(b._start) || a._row-b._row);
      d.events.forEach(e => {delete e._sort;delete e._start;delete e._row;});
    });
    const payload = {title:'Tomorrowland Thailand 2026 | Our Journey',updated:Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm'),timezone:TIMEZONE,days};
    return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({error:String(err.message || err)})).setMimeType(ContentService.MimeType.JSON);
  }
}
