const dataInput = document.getElementById('dataInput');
const queryInput = document.getElementById('queryInput');
const caseSensitiveToggle = document.getElementById('caseSensitive');
const countOverlappingToggle = document.getElementById('countOverlapping');
const highlightToggle = document.getElementById('highlightToggle');
const countButton = document.getElementById('countButton');
const clearButton = document.getElementById('clearButton');
const resultValue = document.getElementById('resultValue');
const resultDetail = document.getElementById('resultDetail');
const probabilityValue = document.getElementById('probabilityValue');
const probabilityDetail = document.getElementById('probabilityDetail');
const probabilityTitle = document.getElementById('probabilityTitle');
const probabilitySubtitle = document.getElementById('probabilitySubtitle');
const probabilityLabel = document.getElementById('probabilityLabel');
const charCount = document.getElementById('charCount');
const wordCount = document.getElementById('wordCount');
const numberCount = document.getElementById('numberCount');
const highlightPreview = document.getElementById('highlightPreview');
const prevMatchButton = document.getElementById('prevMatch');
const nextMatchButton = document.getElementById('nextMatch');
const matchCount = document.getElementById('matchCount');
const occurrenceList = document.getElementById('occurrenceList');
const modeInputs = document.querySelectorAll('input[name="mode"]');

const wordRegex = /[A-Za-z0-9]+(?:'[A-Za-z0-9]+)*/g;
const numberRegex = /-?\d+(?:\.\d+)?/g;

const getMode = () => {
    for (const input of modeInputs) {
        if (input.checked) {
            return input.value;
        }
    }
    return 'word';
};

const normalizeText = (value) => {
    return caseSensitiveToggle.checked ? value : value.toLowerCase();
};

const escapeHtml = (value) => {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
};

let currentMatchIndex = -1;
let matchElements = [];
let occurrenceData = [];

const getTokenPositions = (data, regex) => {
    const tokens = data.matchAll(regex);
    const positions = [];
    for (const token of tokens) {
        positions.push({ index: token.index, length: token[0].length });
    }
    return positions;
};

const getTokenIndexForOccurrence = (tokenPositions, occurrence) => {
    const start = occurrence.index;
    const end = occurrence.index + occurrence.length;
    let left = 0;
    let right = tokenPositions.length - 1;

    while (left <= right) {
        const mid = Math.floor((left + right) / 2);
        const token = tokenPositions[mid];
        const tokenStart = token.index;
        const tokenEnd = token.index + token.length;

        if (end <= tokenStart) {
            right = mid - 1;
        } else if (start >= tokenEnd) {
            left = mid + 1;
        } else {
            return mid + 1;
        }
    }
    return null;
};

const countWords = (data, query) => {
    const words = data.match(wordRegex) || [];
    let count = 0;
    for (const word of words) {
        if (word === query) {
            count += 1;
        }
    }
    return { count, total: words.length };
};

const countNumbers = (data, query) => {
    const numbers = data.match(numberRegex) || [];
    let count = 0;
    for (const number of numbers) {
        if (number === query) {
            count += 1;
        }
    }
    return { count, total: numbers.length };
};

const countCharacters = (data, query, allowOverlapping) => {
    if (!query) {
        return 0;
    }
    let index = 0;
    let count = 0;
    if (!allowOverlapping) {
        while (true) {
            index = data.indexOf(query, index);
            if (index === -1) {
                break;
            }
            count += 1;
            index += query.length;
        }
        return count;
    }
    while (true) {
        index = data.indexOf(query, index);
        if (index === -1) {
            break;
        }
        count += 1;
        index += 1;
    }
    return count;
};

const buildOccurrencesByRegex = (data, query, regex) => {
    const normalizedQuery = normalizeText(query);
    const matcher = new RegExp(regex.source, 'g');
    const occurrences = [];
    let match = matcher.exec(data);

    while (match) {
        const matchText = match[0];
        if (normalizeText(matchText) === normalizedQuery) {
            occurrences.push({
                index: match.index,
                length: matchText.length,
                text: matchText
            });
        }
        match = matcher.exec(data);
    }
    return occurrences;
};

const buildOccurrencesForCharacters = (data, query, allowOverlapping) => {
    if (!query) {
        return [];
    }
    const normalizedData = normalizeText(data);
    const normalizedQuery = normalizeText(query);
    const occurrences = [];
    let index = 0;

    while (true) {
        index = normalizedData.indexOf(normalizedQuery, index);
        if (index === -1) {
            break;
        }
        occurrences.push({ index, length: query.length, text: data.slice(index, index + query.length) });
        index += allowOverlapping ? 1 : query.length;
    }
    return occurrences;
};

const renderHighlights = (data, occurrences) => {
    if (!occurrences.length) {
        return escapeHtml(data);
    }
    const sorted = [...occurrences].sort((a, b) => a.index - b.index);
    let output = '';
    let lastIndex = 0;
    sorted.forEach((occurrence, i) => {
        output += escapeHtml(data.slice(lastIndex, occurrence.index));
        output += `<mark class="highlight-match" data-index="${i}">${escapeHtml(
            data.slice(occurrence.index, occurrence.index + occurrence.length)
        )}</mark>`;
        lastIndex = occurrence.index + occurrence.length;
    });
    output += escapeHtml(data.slice(lastIndex));
    return output;
};

const getLineNumber = (data, index) => {
    return data.slice(0, index).split('\n').length;
};

const renderOccurrences = (data, occurrences) => {
    occurrenceList.innerHTML = '';
    if (!occurrences.length) {
        const empty = document.createElement('li');
        empty.className = 'occurrence-empty';
        empty.textContent = 'No matches yet.';
        occurrenceList.appendChild(empty);
        return;
    }

    const wordPositions = getTokenPositions(data, wordRegex);
    const fragment = document.createDocumentFragment();
    occurrences.forEach((occurrence, i) => {
        const item = document.createElement('li');
        item.className = 'occurrence-item';
        item.dataset.index = i.toString();
        const line = getLineNumber(data, occurrence.index);
        const wordIndex = getTokenIndexForOccurrence(wordPositions, occurrence);
        item.innerHTML = `
            <strong>Occurrence ${i + 1}</strong>
            <span>Line ${line} • Word ${wordIndex ?? '-'}</span>
            <span>${escapeHtml(occurrence.text)}</span>
        `;
        fragment.appendChild(item);
    });
    occurrenceList.appendChild(fragment);
};

const updateStats = () => {
    const data = dataInput.value;
    charCount.textContent = data.length.toString();
    wordCount.textContent = (data.match(wordRegex) || []).length.toString();
    numberCount.textContent = (data.match(numberRegex) || []).length.toString();
};

const updateProbability = (data, occurrences, mode) => {
    if (mode === 'character') {
        probabilityTitle.textContent = 'Character Probability';
        probabilitySubtitle.textContent = 'Chance that a random character is the variable being counted.';
        probabilityLabel.textContent = 'Character Probability';
    } else if (mode === 'number') {
        probabilityTitle.textContent = 'Number Probability';
        probabilitySubtitle.textContent = 'Chance that a random number is the variable being counted.';
        probabilityLabel.textContent = 'Number Probability';
    } else {
        probabilityTitle.textContent = 'Word Probability';
        probabilitySubtitle.textContent = 'Chance that a random word is the variable being counted.';
        probabilityLabel.textContent = 'Word Probability';
    }

    if (!data) {
        probabilityValue.textContent = '0%';
        probabilityDetail.textContent = 'Enter data and a variable to start.';
        return;
    }

    if (mode === 'character') {
        const covered = new Array(data.length).fill(false);
        occurrences.forEach((occurrence) => {
            const start = occurrence.index;
            const end = Math.min(start + occurrence.length, data.length);
            for (let i = start; i < end; i += 1) {
                covered[i] = true;
            }
        });
        const matchedCharacters = covered.reduce((sum, value) => sum + (value ? 1 : 0), 0);
        const probability = data.length ? (matchedCharacters / data.length) * 100 : 0;
        probabilityValue.textContent = `${probability.toFixed(2)}%`;
        probabilityDetail.textContent = `Matched ${matchedCharacters} of ${data.length} characters.`;
        return;
    }

    const regex = mode === 'number' ? numberRegex : wordRegex;
    const tokenPositions = getTokenPositions(data, regex);
    const totalTokens = tokenPositions.length;
    if (!totalTokens) {
        probabilityValue.textContent = '0%';
        probabilityDetail.textContent = mode === 'number' ? 'No numbers found in the data.' : 'No words found in the data.';
        return;
    }

    const matchedTokenIndexes = new Set();
    occurrences.forEach((occurrence) => {
        const tokenIndex = getTokenIndexForOccurrence(tokenPositions, occurrence);
        if (tokenIndex !== null) {
            matchedTokenIndexes.add(tokenIndex);
        }
    });

    const matchedTokens = matchedTokenIndexes.size;
    const probability = (matchedTokens / totalTokens) * 100;
    probabilityValue.textContent = `${probability.toFixed(2)}%`;
    probabilityDetail.textContent = mode === 'number'
        ? `Matched ${matchedTokens} of ${totalTokens} numbers.`
        : `Matched ${matchedTokens} of ${totalTokens} words.`;
};

const updateHighlight = () => {
    const rawData = dataInput.value;
    const rawQuery = queryInput.value.trim();
    const mode = getMode();

    if (!rawData || !rawQuery) {
        highlightPreview.textContent = 'Enter data and a variable to start.';
        matchCount.textContent = '0 matches';
        matchElements = [];
        currentMatchIndex = -1;
        occurrenceData = [];
        renderOccurrences('', []);
        updateProbability('', [], mode);
        updateProbability('', [], mode);
        return;
    }

    if (mode === 'word') {
        occurrenceData = buildOccurrencesByRegex(rawData, rawQuery, wordRegex);
    } else if (mode === 'number') {
        occurrenceData = buildOccurrencesByRegex(rawData, rawQuery, numberRegex);
    } else {
        const allowOverlapping = countOverlappingToggle.checked;
        occurrenceData = buildOccurrencesForCharacters(rawData, rawQuery, allowOverlapping);
    }

    matchCount.textContent = `${occurrenceData.length} match${occurrenceData.length === 1 ? '' : 'es'}`;
    if (highlightToggle.checked) {
        highlightPreview.innerHTML = renderHighlights(rawData, occurrenceData);
        matchElements = Array.from(highlightPreview.querySelectorAll('.highlight-match'));
        currentMatchIndex = matchElements.length ? 0 : -1;
        updateCurrentMatch();
    } else {
        highlightPreview.textContent = 'Highlighting is turned off.';
        matchElements = [];
        currentMatchIndex = -1;
    }
    renderOccurrences(rawData, occurrenceData);
    updateProbability(rawData, occurrenceData, mode);
};

const updateCurrentMatch = () => {
    matchElements.forEach((element) => {
        element.classList.remove('highlight-current');
    });
    const listItems = occurrenceList.querySelectorAll('.occurrence-item');
    listItems.forEach((item) => item.classList.remove('active'));
    if (!matchElements.length || currentMatchIndex < 0) {
        return;
    }
    const active = matchElements[currentMatchIndex];
    active.classList.add('highlight-current');
    const activeItem = occurrenceList.querySelector(`.occurrence-item[data-index="${currentMatchIndex}"]`);
    if (activeItem) {
        activeItem.classList.add('active');
        activeItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    active.scrollIntoView({ behavior: 'smooth', block: 'center' });
};

const navigateMatch = (direction) => {
    if (!matchElements.length) {
        return;
    }
    const total = matchElements.length;
    currentMatchIndex = (currentMatchIndex + direction + total) % total;
    updateCurrentMatch();
};

const updateResult = () => {
    const rawData = dataInput.value;
    const rawQuery = queryInput.value.trim();
    const mode = getMode();

    if (!rawData || !rawQuery) {
        resultValue.textContent = '0';
        resultDetail.textContent = 'Enter data and a variable to start.';
        return;
    }

    let data = normalizeText(rawData);
    let query = normalizeText(rawQuery);

    if (mode === 'word') {
        const result = countWords(data, query);
        resultValue.textContent = result.count.toString();
        resultDetail.textContent = `Matched ${result.count} of ${result.total} words.`;
        return;
    }

    if (mode === 'number') {
        const result = countNumbers(data, query);
        resultValue.textContent = result.count.toString();
        resultDetail.textContent = `Matched ${result.count} of ${result.total} numbers.`;
        return;
    }

    const allowOverlapping = countOverlappingToggle.checked;
    const count = countCharacters(data, query, allowOverlapping);
    resultValue.textContent = count.toString();
    resultDetail.textContent = allowOverlapping
        ? `Matched ${count} overlapping occurrences.`
        : `Matched ${count} occurrences.`;
};

const handleInputChange = () => {
    updateStats();
    updateResult();
    updateHighlight();
};

const clearAll = () => {
    dataInput.value = '';
    queryInput.value = '';
    resultValue.textContent = '0';
    resultDetail.textContent = 'Enter data and a variable to start.';
    updateStats();
    updateHighlight();
};

dataInput.addEventListener('input', handleInputChange);
queryInput.addEventListener('input', handleInputChange);
caseSensitiveToggle.addEventListener('change', updateResult);
caseSensitiveToggle.addEventListener('change', updateHighlight);
countOverlappingToggle.addEventListener('change', updateResult);
countOverlappingToggle.addEventListener('change', updateHighlight);
highlightToggle.addEventListener('change', updateHighlight);
modeInputs.forEach((input) => {
    input.addEventListener('change', updateResult);
    input.addEventListener('change', updateHighlight);
});
countButton.addEventListener('click', updateResult);
countButton.addEventListener('click', updateHighlight);
clearButton.addEventListener('click', clearAll);
prevMatchButton.addEventListener('click', () => navigateMatch(-1));
nextMatchButton.addEventListener('click', () => navigateMatch(1));
occurrenceList.addEventListener('click', (event) => {
    const target = event.target.closest('.occurrence-item');
    if (!target) {
        return;
    }
    currentMatchIndex = Number(target.dataset.index);
    updateCurrentMatch();
});

updateStats();

