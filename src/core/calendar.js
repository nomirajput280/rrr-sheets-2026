const uid = () => globalThis.crypto?.randomUUID?.() || String(Date.now()) + Math.random().toString(36).slice(2);
const escapeText = s => String(s ?? '').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
const unescapeText = s => String(s ?? '').replace(/\\n/gi,'\n').replace(/\\,/g,',').replace(/\\;/g,';').replace(/\\\\/g,'\\');
const utcStamp = value => new Date(value).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');

function parseDate(value, isDateOnly = false) {
  const v = String(value || '');
  if (isDateOnly && /^\d{8}$/.test(v)) return new Date(+v.slice(0,4), +v.slice(4,6)-1, +v.slice(6,8)).toISOString();
  const m = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/);
  if (!m) return null;
  if (m[7]) return new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6])).toISOString();
  return new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6]).toISOString();
}
export function parseICS(source) {
  if (typeof source !== 'string' || source.length > 10 * 1024 * 1024) throw new Error('Calendar file is too large or invalid.');
  const lines = source.replace(/\r?\n[ \t]/g,'').split(/\r?\n/);
  const events=[]; let item=null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { item={id:uid(),title:'Untitled event'}; continue; }
    if (line === 'END:VEVENT') { if(item?.start) events.push(item); item=null; continue; }
    if (!item) continue;
    const i=line.indexOf(':'); if(i<0) continue;
    const rawKey=line.slice(0,i), key=rawKey.split(';')[0].toUpperCase(), value=line.slice(i+1);
    if(key==='UID') item.id=value.split('@')[0] || item.id;
    if(key==='SUMMARY') item.title=unescapeText(value);
    if(key==='DESCRIPTION') item.notes=unescapeText(value);
    if(key==='LOCATION') item.location=unescapeText(value);
    if(key==='DTSTART') item.start=parseDate(value, /VALUE=DATE/i.test(rawKey));
    if(key==='DTEND') item.end=parseDate(value, /VALUE=DATE/i.test(rawKey));
  }
  return events;
}
export function buildICS(events, calendarName='RRR Office Calendar') {
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','CALSCALE:GREGORIAN','PRODID:-//RRR Tech Limited//RRR Office 2026//EN','X-WR-CALNAME:'+escapeText(calendarName)];
  for(const e of events||[]){
    if(!e?.start || !Number.isFinite(new Date(e.start).getTime())) continue;
    lines.push('BEGIN:VEVENT','UID:'+escapeText(e.id||uid())+'@rrr-office','DTSTAMP:'+utcStamp(new Date()),
      'DTSTART:'+utcStamp(e.start),'DTEND:'+utcStamp(e.end||e.start),'SUMMARY:'+escapeText(e.title||'Untitled event'),
      'LOCATION:'+escapeText(e.location),'DESCRIPTION:'+escapeText(e.notes),'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
