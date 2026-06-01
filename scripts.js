const exponentInput = document.getElementById("exponentInput");
const illionInput = document.getElementById("illionInput");
const numberInput = document.getElementById("numberInput");
const solveButton = document.getElementById("solveButton");
const latinNameBox = document.getElementById("latinName");
const sttButton = document.getElementById("stt");


const ONES     = [{fix: '', special: []}, {fix: 'Un', special: []},            {fix: 'Duo', special: []},              {fix: 'Tre', special: ['S']},            {fix: 'Quattuor', special: []},             {fix: 'Quin', special: []},                 {fix: 'Se', special: ['SX']},       {fix: 'Septe', special: ['MN']},      {fix: 'Octo', special: []},               {fix: 'Nove', special: ['MN']}  ];
const TENS     = [{fix: '', special: []}, {fix: 'Deci', special: ['N']},       {fix: 'Viginti', special: ['M', 'S']},  {fix: 'Triginta', special: ['N', 'S']},  {fix: 'Quadraginta', special: ['N', 'S']},  {fix: 'Quinquaginta', special: ['N', 'S']}, {fix: 'Sexaginta', special: ['N']}, {fix: 'Septuaginta', special: ['N']}, {fix: 'Octoginta', special: ['M', 'X']},  {fix: 'Nonaginta', special: []} ];
const HUNDREDS = [{fix: '', special: []}, {fix: 'Centi', special: ['N', 'X']}, {fix: 'Ducenti', special: ['N']},       {fix: 'Trecenti', special: ['N', 'S']},  {fix: 'Quadringenti', special: ['N', 'S']}, {fix: 'Quingenti', special: ['N', 'S']},    {fix: 'Sescenti', special: ['N']},  {fix: 'Septingenti', special: ['N']}, {fix: 'Octingenti', special: ['M', 'X']}, {fix: 'Nongenti', special: []}  ];
const SPECIAL  = { 0: 'One', 1: 'Ten', 2: 'One Hundred', 3: 'One Thousand', 4: 'Ten Thousand', 5: 'Hundred Thousand', 6: 'One Million', 7: 'Ten Million', 8: 'Hundred Million', 9: 'One Billion', 10: 'Ten Billion', 11: 'Hundred Billion', 12: 'One Trillion', 13: 'Ten Trillion', 14: 'Hundred Trillion', 15: 'One Quadrillion', 16: 'Ten Quadrillion', 17: 'Hundred Quadrillion', 18: 'One Quintillion', 19: 'Ten Quintillion', 20: 'Hundred Quintillion', 21: 'One Sextillion', 22: 'Ten Sextillion', 23: 'Hundred Sextillion', 24: 'One Septillion', 25: 'Ten Septillion', 26: 'Hundred Septillion', 27: 'One Octillion', 28: 'Ten Octillion', 29: 'Hundred Octillion', 30: 'One Nonillion', 31: 'Ten Nonillion', 32: 'Hundred Nonillion'};
const VOWELS = new Set(['a','e','i','o','u','A','E','I','O','U']);
const AMOUNTS  = ["One", "Ten", "One Hundred"];
const POSTFIX_RULES = { 'Tre':   { 'S': 'Tres',   'X': 'Tres'   }, 'Se':    { 'S': 'Ses',    'X': 'Sex'    }, 'Septe': { 'M': 'Septem', 'N': 'Septen' }, 'Nove':  { 'M': 'Novem',  'N': 'Noven'  },};
const SMALL_ILLIONS = ['', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion'];

// 1. Automatically format and add commas as the user types
exponentInput.addEventListener('input', handleInput);
illionInput.addEventListener('input', handleInput);
numberInput.addEventListener('input', handleInput);

function handleInput(e){
    let cursorPosition = e.target.selectionStart;
    let originalLength = e.target.value.length;

    // 2. Strip out all characters that aren't digits
    let cleanValue = e.target.value.replace(/\D/g, '');
    if (cleanValue === '') return;

    // Convert to formatted string with commas
    e.target.value = formatNum(capNumber(cleanValue));

    // Adjust cursor position so it doesn't jump to the end
    let newLength = e.target.value.length;
    cursorPosition = cursorPosition + (newLength - originalLength);
    e.target.setSelectionRange(cursorPosition, cursorPosition);

    switch (e.target.id){
        case 'exponentInput': {
            illionInput.value = formatNum(expToIllion(cleanValue));
            if (settings.numberInput) numberInput.value = formatNum(expToNum(capNumber(cleanValue, 5)));
            break;
        }
        case 'illionInput': {
            const exp = illionToExp(cleanValue);
            exponentInput.value = formatNum(exp);
            if (settings.numberInput) numberInput.value = formatNum(expToNum(capNumber(exp, 5)));
            break;
        }
        case 'numberInput': {
            const exp = numberToExp(cleanValue);
            exponentInput.value = formatNum(exp);
            illionInput.value = formatNum(expToIllion(exp));
            break;
        }
    }
    if (settings.autoSolve) {
        solveStart();
    }
}

// 2. Handle click event on the button
solveButton.addEventListener("click", solveStart);

sttButton.addEventListener("click", speak);

window.addEventListener('DOMContentLoaded', () => {
    // 1. Look at the URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    
    const exp = urlParams.get('exponent');
    if (exp) {
        exponentInput.value = exp;
        illionInput.value = expToIllion(exp);
        solveStart();
    }
});

// 3. Your solve logic function
function solve(value) {
    const num = BigInt(value);
    if (num <= 32n) {
        latinNameBox.textContent = SPECIAL[Number(num)];
        return;
    }
    const base = num - 3n;
    const remainder = base % 3n;
    const illionversion = base / 3n;
    // t1.textContent = illionversion;
    const result = nameIllion(illionversion);
    latinNameBox.textContent = AMOUNTS[Number(remainder)] + ' ' + result.charAt(0).toUpperCase() + result.slice(1).toLowerCase();
    sttButton.removeAttribute("disabled");
    if (settings.autoSpeak){
        speak();
    }
}
function splitInto3(number) {
    if (number == null || number === '') return [];
    const str = BigInt(number).toString();
    const offset = str.length % 3;
    const groups = offset ? [str.slice(0, offset)] : [];
    for (let i = offset; i < str.length; i += 3) groups.push(str.slice(i, i + 3));
    return groups;
}
function resolvePostfix(current) {
    if (current.length <= 1) return;

    const nextSpecials = 
        (current[1].fix === '' && current.length >= 2)
        ? (current[2]?.special ?? [])
        : current[1].special;

    const rule = POSTFIX_RULES[current[0].fix];
    if (!rule || nextSpecials.length === 0) return;

    for (const special of nextSpecials) {
        if (rule[special]) {
            current[0].fix = rule[special];
        }
    }
}
function nameIllion(n) {
    const num = typeof n === 'bigint' ? n : BigInt(n);

    // Tier 1: standard dictionary words, Conway-Guy doesn't apply here
    if (num >= 1n && num <= 9n) return SMALL_ILLIONS[Number(num)];

    // Tier 2: single Conway-Guy group (10–999)
    if (num < 1000n) {
        const joined = nameGroup(num.toString()).join('');
        const trimmed = VOWELS.has(joined.at(-1)) ? joined.slice(0, -1) : joined;
        return trimmed + 'illion';
    }

    // Tier 3: recursive — each 3-digit chunk is itself named via nameIllion
    const groups = splitInto3(num);
    return groups.map((group, i) => {
        const isLast = i === groups.length - 1;
        if (group === '000') return isLast ? 'nillion' : 'nilli';    // zero groups
        const name = nameIllion(group);                               // recurse
        return isLast ? name : name.slice(0, -2);                    // trim "on" → "...illi" connector
    }).join('');
}
function nameGroup(threeDigitString) {
    const str = threeDigitString.padStart(3, '0');
    const [hIndex, tIndex, oIndex] = str.split('');
    const temp = [
        {...ONES[oIndex]},
        {...TENS[tIndex]},
        {...HUNDREDS[hIndex]}
    ];
    resolvePostfix(temp);
    return temp.map(item => item.fix);
}
function solveStart(){
    const formattedValue = exponentInput.value.replace(/,/g, '');
    
    // Check if the input is empty or invalid
    if (formattedValue === '') {
        latinNameBox.textContent = "Please enter a number";
        return;
    }

    latinNameBox.textContent = '...';

    solve(formattedValue);
}
function speak(){
    const msg = new SpeechSynthesisUtterance();
    if (latinNameBox.textContent != '...') {
        msg.text = latinNameBox.textContent;
        window.speechSynthesis.speak(msg);
    }
}


function illionToExp(num) {
    return (BigInt(num) * 3n) + 3n;
}
function expToIllion(num) {
    return ((BigInt(num) - 3n) / 3n);
}

function illionToExpLong(num) {
    return (BigInt(num) * 6);
}
function expToIllionLong(num) {
    return (BigInt(num) / 6);
}

function numberToExp(num){
    return BigInt(BigInt(num).toString().length - 1)
}
function expToNum(num){
    return 10n ** BigInt(num);
}
function formatNum(num) {
    return BigInt(num).toLocaleString('en-US');
}
function capNumber(num, maxLength = 1000){
     const numStr = String(num);
  
    // If it's already short enough, return it as-is
    if (numStr.length <= maxLength) return num;
    
    // Slice to max length and convert back to BigInt
    return BigInt(numStr.slice(0, maxLength));
}

// ── Settings State ──
// Single source of truth. Read anywhere: if (settings.autoSolve) { ... }
const settings = {
    autoSolve: true,
    autoSpeak: false,
    darkMode:  false,
    numberInput: false,
    longMode: false
};

// ── Modal open / close ──
const overlay  = document.getElementById('settingsOverlay');
const openBtn  = document.getElementById('settingsBtn');
const closeBtn = document.getElementById('closeModal');

openBtn.addEventListener('click', () => {
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
});

function closeModal() {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
}

closeBtn.addEventListener('click', closeModal);
overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

// ── Sync checkboxes → state object ──
function syncSettings() {
    settings.autoSolve = document.getElementById('optionA').checked;
    settings.autoSpeak = document.getElementById('optionB').checked;
    settings.darkMode  = document.getElementById('optionD').checked;
    settings.numberInput = document.getElementById('optionE').checked;
    settings.longMode = document.getElementById('optionC').checked;

    if (settings.darkMode) {
        document.documentElement.setAttribute('data-theme', 'dark');
    } else {
        document.documentElement.removeAttribute('data-theme');
    }
    numberInput.disabled = !settings.numberInput;
}

['optionA', 'optionB', 'optionD', 'optionE', 'optionC'].forEach(id => {
    document.getElementById(id).addEventListener('change', syncSettings);
});
syncSettings();