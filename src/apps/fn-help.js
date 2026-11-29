// Short syntax + description for formula autocomplete (Excel-compatible names)
const H = `SUM|number1, [number2], …|Adds numbers
AVERAGE|number1, [number2], …|Arithmetic mean
COUNT|value1, [value2], …|Counts numbers
COUNTA|value1, [value2], …|Counts non-empty cells
COUNTBLANK|range|Counts empty cells
COUNTIF|range, criteria|Counts cells matching a condition
COUNTIFS|range1, criteria1, …|Counts with several conditions
SUMIF|range, criteria, [sum_range]|Sums cells matching a condition
SUMIFS|sum_range, range1, criteria1, …|Sums with several conditions
AVERAGEIF|range, criteria, [avg_range]|Average with a condition
AVERAGEIFS|avg_range, range1, criteria1, …|Average with several conditions
MAXIFS|max_range, range1, criteria1, …|Largest value with conditions
MINIFS|min_range, range1, criteria1, …|Smallest value with conditions
MAX|number1, …|Largest value
MIN|number1, …|Smallest value
MEDIAN|number1, …|Middle value
MODE|number1, …|Most frequent value
LARGE|array, k|k-th largest
SMALL|array, k|k-th smallest
RANK|number, ref, [order]|Rank of a number in a list
ROUND|number, digits|Rounds a number
ROUNDUP|number, digits|Rounds away from zero
ROUNDDOWN|number, digits|Rounds toward zero
INT|number|Rounds down to integer
MOD|number, divisor|Remainder
ABS|number|Absolute value
SQRT|number|Square root
POWER|number, power|Raises to a power
PRODUCT|number1, …|Multiplies
SUMPRODUCT|array1, [array2], …|Sum of products
RAND||Random number 0–1
RANDBETWEEN|bottom, top|Random integer
IF|test, value_if_true, [value_if_false]|Conditional result
IFS|test1, value1, [test2, value2], …|First true condition
IFERROR|value, value_if_error|Fallback when an error occurs
IFNA|value, value_if_na|Fallback for #N/A
SWITCH|expr, value1, result1, …, [default]|Matches a value
AND|logical1, …|TRUE if all are true
OR|logical1, …|TRUE if any is true
NOT|logical|Reverses TRUE/FALSE
XOR|logical1, …|Exclusive OR
LET|name1, value1, …, calculation|Names values inside a formula
VLOOKUP|lookup, table, col_index, [exact FALSE]|Vertical lookup
HLOOKUP|lookup, table, row_index, [exact FALSE]|Horizontal lookup
XLOOKUP|lookup, lookup_array, return_array, [if_not_found], [match_mode], [search_mode]|Modern lookup
XMATCH|lookup, lookup_array, [match_mode], [search_mode]|Position of a value
LOOKUP|lookup, lookup_vector, [result_vector]|Approximate lookup
INDEX|array, row, [col]|Value at a position
MATCH|lookup, array, [type]|Position of a value
CHOOSE|index, value1, …|Picks from a list
OFFSET|ref, rows, cols, [height], [width]|Shifted reference
INDIRECT|ref_text|Reference from text
ROW|[ref]|Row number
COLUMN|[ref]|Column number
ROWS|array|Number of rows
COLUMNS|array|Number of columns
FILTER|array, include, [if_empty]|Filters rows (spills)
SORT|array, [index], [order]|Sorts (spills)
SORTBY|array, by_array, [order]|Sorts by another range
UNIQUE|array|Unique values (spills)
SEQUENCE|rows, [cols], [start], [step]|Number sequence (spills)
TRANSPOSE|array|Swaps rows/columns
TOCOL|array|Array to one column
TOROW|array|Array to one row
TAKE|array, rows, [cols]|First/last rows or columns
DROP|array, rows, [cols]|Removes rows or columns
CHOOSECOLS|array, col1, …|Picks columns
CHOOSEROWS|array, row1, …|Picks rows
CONCATENATE|text1, …|Joins text
CONCAT|text1, …|Joins text and ranges
TEXTJOIN|delimiter, ignore_empty, text1, …|Joins with a delimiter
TEXTBEFORE|text, delimiter, [n]|Text before a delimiter
TEXTAFTER|text, delimiter, [n]|Text after a delimiter
LEFT|text, [n]|First characters
RIGHT|text, [n]|Last characters
MID|text, start, n|Characters from the middle
LEN|text|Length of text
UPPER|text|Upper case
LOWER|text|Lower case
PROPER|text|Title Case
TRIM|text|Removes extra spaces
SUBSTITUTE|text, old, new, [instance]|Replaces text
REPLACE|text, start, n, new|Replaces by position
FIND|find, within, [start]|Case-sensitive position
SEARCH|find, within, [start]|Case-insensitive position
TEXT|value, format|Formats a number as text
VALUE|text|Text to number
REPT|text, times|Repeats text
EXACT|text1, text2|Exact comparison
TODAY||Today's date
NOW||Current date and time
DATE|year, month, day|Builds a date
YEAR|date|Year of a date
MONTH|date|Month of a date
DAY|date|Day of a date
WEEKDAY|date, [type]|Day of week
WEEKNUM|date, [type]|Week number
EDATE|start, months|Date months away
EOMONTH|start, months|End of month
DATEDIF|start, end, unit|Difference between dates
NETWORKDAYS|start, end, [holidays]|Working days between
WORKDAY|start, days, [holidays]|Date after working days
DAYS|end, start|Days between
HOUR|time|Hour
MINUTE|time|Minute
PMT|rate, nper, pv, [fv], [type]|Loan payment
FV|rate, nper, pmt, [pv], [type]|Future value
PV|rate, nper, pmt, [fv], [type]|Present value
NPV|rate, value1, …|Net present value
IRR|values, [guess]|Internal rate of return
RATE|nper, pmt, pv, [fv]|Interest rate
NPER|rate, pmt, pv, [fv]|Number of periods
STDEV|number1, …|Sample standard deviation
STDEV.P|number1, …|Population standard deviation
VAR|number1, …|Sample variance
CORREL|array1, array2|Correlation
FORECAST|x, known_y, known_x|Linear forecast
TREND|known_y, [known_x], [new_x]|Linear trend (spills)
FREQUENCY|data, bins|Frequency distribution
PERCENTILE|array, k|k-th percentile
QUARTILE|array, quart|Quartile
ISBLANK|value|Is empty?
ISNUMBER|value|Is a number?
ISTEXT|value|Is text?
ISERROR|value|Is any error?
CONVERT|number, from_unit, to_unit|Unit conversion
HYPERLINK|url, [label]|Clickable link`;
export const FN_HELP = Object.fromEntries(H.split('\n').map((l) => { const [n, a, d] = l.split('|'); return [n, [a, d]]; }));

// Turn Excel-style input into something HyperFormula accepts:
//  - bare TRUE / FALSE  ->  TRUE() / FALSE()
//  - LET(name, value, …, calc)  ->  calc with names substituted
export function prepFormula(f) {
  if (!f || f[0] !== '=') return f;
  let out = mapOutsideStrings(f, (s) => s.replace(/(^|[^A-Za-z0-9_.$!'])(TRUE|FALSE)(?![A-Za-z0-9_.(!])/gi, (m, p, w) => p + w.toUpperCase() + '()'));
  if (/\bLET\s*\(/i.test(out)) out = expandLet(out);
  return out;
}
function mapOutsideStrings(f, fn) { return f.split(/("(?:[^"]|"")*")/).map((p, i) => (i % 2 ? p : fn(p))).join(''); }
function splitArgs(s) { const args = []; let d = 0, q = false, cur = ''; for (const ch of s) { if (ch === '"') q = !q; if (!q) { if (ch === '(' || ch === '{') d++; else if (ch === ')' || ch === '}') d--; else if (ch === ',' && d === 0) { args.push(cur); cur = ''; continue; } } cur += ch; } args.push(cur); return args; }
function expandLet(f) {
  for (let guard = 0; guard < 20; guard++) {
    const re = /(^|[^A-Za-z0-9_.])LET\s*\(/gi; let m, found = null;
    // find innermost-last LET outside strings
    const masked = mapOutsideStrings(f, (s) => s).replace(/"(?:[^"]|"")*"/g, (x) => '_'.repeat(x.length));
    while ((m = re.exec(masked))) found = m;
    if (!found) return f;
    const start = found.index + found[1].length; const open = masked.indexOf('(', start);
    let d = 0, end = -1; for (let i = open; i < masked.length; i++) { if (masked[i] === '(') d++; else if (masked[i] === ')') { d--; if (!d) { end = i; break; } } }
    if (end < 0) return f;
    const args = splitArgs(f.slice(open + 1, end)).map((a) => a.trim());
    if (args.length < 3 || args.length % 2 === 0) return f;
    let calc = args[args.length - 1]; const pairs = [];
    for (let i = 0; i < args.length - 1; i += 2) pairs.push([args[i], args[i + 1]]);
    for (let i = pairs.length - 1; i >= 0; i--) { const [n, v] = pairs[i]; const sub = (txt) => mapOutsideStrings(txt, (s) => s.replace(new RegExp(`(^|[^A-Za-z0-9_.$])${n.replace(/[.]/g, '\\.')}(?![A-Za-z0-9_.(])`, 'gi'), (mm, p) => p + '(' + v + ')')); calc = sub(calc); }
    f = f.slice(0, start) + '(' + calc + ')' + f.slice(end + 1);
  }
  return f;
}
