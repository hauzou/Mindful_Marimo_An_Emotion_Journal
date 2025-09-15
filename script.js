document.addEventListener('DOMContentLoaded', () => {

    // --- DOM要素の取得 ---
    const nurturingDaysEl = document.getElementById('nurturing-days');
    const marimoSizeEl = document.getElementById('marimo-size');
    const aquariumEl = document.getElementById('aquarium');
    const marimoEl = document.getElementById('marimo');
    const waterChangeBtn = document.getElementById('water-change-btn');
    const resetBtn = document.getElementById('reset-btn');

    const diaryForm = document.getElementById('diary-form');
    const eventEl = document.getElementById('event');
    const emotionTagsContainerEl = document.getElementById('emotion-tags-container');
    const emotionTextEl = document.getElementById('emotion-text');
    const reasonEl = document.getElementById('reason');
    const emotionLevelEl = document.getElementById('emotion-level');
    const diaryLogEl = document.getElementById('diary-log');
    const copyAllBtn = document.getElementById('copy-all-btn');

    const debugSwitch = document.getElementById('debug-switch');
    const debugControls = document.getElementById('debug-controls');
    const debugDateEl = document.getElementById('debug-date');
    const debugApplyBtn = document.getElementById('debug-apply-btn');

    // --- 定数定義 ---
    const EMOTIONS = [
        '嬉しい', '楽しい', '安心', 'ワクワク', '好き', '感謝', '誇り', '悲しい', '寂しい', '悔しい', 
        '怒り', '苛立ち', '不安', '恐れ', '緊張', '疲れ', '驚き', '混乱', '恥ずかしい', '罪悪感', 
        '後悔', '無力感', '孤独', '充実', '希望'
    ];
    const MAX_DEGRADE_DAYS = 30;

    // --- アプリケーションの状態管理 ---
    let state = {};

    function loadState() {
        const savedState = localStorage.getItem('marimoDiaryState');
        if (savedState) {
            state = JSON.parse(savedState);
        } else {
            state = {
                startDate: new Date().toISOString(),
                marimoSize: 100,
                lastWaterChange: new Date().toISOString(),
                diaries: []
            };
        }
    }

    function saveState() {
        localStorage.setItem('marimoDiaryState', JSON.stringify(state));
    }

    // --- 日記パートのロジック ---

    function populateEmotionTags() {
        emotionTagsContainerEl.innerHTML = '';
        EMOTIONS.forEach(emotion => {
            const tag = document.createElement('span');
            tag.className = 'emotion-tag';
            tag.textContent = emotion;
            tag.dataset.emotion = emotion;
            emotionTagsContainerEl.appendChild(tag);
        });
    }

    function handleEmotionTagClick(e) {
        if (e.target.classList.contains('emotion-tag')) {
            e.target.classList.toggle('selected');
        }
    }

    function handleDiarySubmit(e) {
        e.preventDefault();

        const selectedEmotions = [...emotionTagsContainerEl.querySelectorAll('.emotion-tag.selected')]
            .map(tag => tag.dataset.emotion);

        if (emotionTextEl.value.trim() !== '') {
            selectedEmotions.push(emotionTextEl.value.trim());
        }

        if (!eventEl.value || selectedEmotions.length === 0) {
            alert('「出来事」と「感情」は必須項目です。');
            return;
        }

        const newDiary = {
            id: Date.now(),
            date: new Date().toISOString(),
            event: eventEl.value,
            emotion: selectedEmotions,
            reason: reasonEl.value,
            level: emotionLevelEl.value
        };

        state.diaries.push(newDiary);
        growMarimo();
        
        saveState();
        renderDiaryLog();
        renderMarimo();

        diaryForm.reset();
        emotionTextEl.value = '';
        emotionTagsContainerEl.querySelectorAll('.emotion-tag.selected').forEach(tag => {
            tag.classList.remove('selected');
        });
    }

    function renderDiaryLog() {
        diaryLogEl.innerHTML = '';
        [...state.diaries].reverse().forEach(diary => {
            const entry = document.createElement('div');
            entry.className = 'log-entry';
            const date = new Date(diary.date).toLocaleString('ja-JP');
            const emotionText = Array.isArray(diary.emotion) ? diary.emotion.join(', ') : diary.emotion;

            const content = `
                <div class="log-header">
                    ${date} - [${emotionText}] レベル: ${diary.level}
                    <button class="copy-btn" data-id="${diary.id}">コピー</button>
                </div>
                <div class="log-content">
                    <p><b>出来事:</b> ${diary.event}</p>
                    <p><b>理由:</b> ${diary.reason || '記載なし'}</p>
                </div>
            `;
            entry.innerHTML = content;
            diaryLogEl.appendChild(entry);
        });
    }

    function handleCopyDiary(e) {
        if (!e.target.classList.contains('copy-btn')) return;
        const diaryId = Number(e.target.dataset.id);
        const diary = state.diaries.find(d => d.id === diaryId);
        if (!diary) return;

        const emotionText = Array.isArray(diary.emotion) ? diary.emotion.join(', ') : diary.emotion;
        const textToCopy = `
【日記 ${new Date(diary.date).toLocaleString('ja-JP')}】
感情: ${emotionText} (レベル: ${diary.level})
出来事: ${diary.event}
理由: ${diary.reason || '記載なし'}
        `.trim();

        navigator.clipboard.writeText(textToCopy).then(() => {
            alert('日記をクリップボードにコピーしました。');
        }).catch(err => {
            console.error('コピーに失敗しました: ', err);
            alert('コピーに失敗しました。');
        });
    }

    function handleCopyAllDiaries() {
        if (state.diaries.length === 0) {
            alert('コピーする日記がありません。');
            return;
        }

        const allDiariesText = state.diaries.map(diary => {
            const emotionText = Array.isArray(diary.emotion) ? diary.emotion.join(', ') : diary.emotion;
            return `
【日記 ${new Date(diary.date).toLocaleString('ja-JP')}】
感情: ${emotionText} (レベル: ${diary.level})
出来事: ${diary.event}
理由: ${diary.reason || '記載なし'}
            `.trim();
        }).join('\n\n--------------------\n\n');

        navigator.clipboard.writeText(allDiariesText).then(() => {
            alert('すべての日記をクリップボードにコピーしました。');
        }).catch(err => {
            console.error('コピーに失敗しました: ', err);
            alert('コピーに失敗しました。');
        });
    }

    // --- 育成パートのロジック ---

    function growMarimo() {
        state.marimoSize += 1;
    }

    function getDaysSinceLastWaterChange() {
        const lastChange = new Date(state.lastWaterChange);
        const today = new Date();
        const diffTime = Math.abs(today - lastChange);
        return Math.floor(diffTime / (1000 * 60 * 60 * 24));
    }

    function getNurturingDays() {
        const start = new Date(state.startDate);
        const today = new Date();
        const diffTime = Math.abs(today - start);
        return Math.floor(diffTime / (1000 * 60 * 60 * 24));
    }

    function handleWaterChange() {
        const today = new Date();
        const lastChange = new Date(state.lastWaterChange);
        if (today.toDateString() === lastChange.toDateString()) {
            alert('水換えは1日に1回までです。');
            return;
        }
        state.lastWaterChange = today.toISOString();
        saveState();
        renderMarimo();
        alert('水を換えました！');
    }

    function handleReset() {
        if (!confirm('本当にまりもをリセットしますか？育成状況はすべて失われます。')) return;
        state = {
            startDate: new Date().toISOString(),
            marimoSize: 100,
            lastWaterChange: new Date().toISOString(),
            diaries: state.diaries
        };
        saveState();
        init();
    }

    function renderMarimo() {
        const days = getDaysSinceLastWaterChange();
        const isWithered = days >= MAX_DEGRADE_DAYS;

        nurturingDaysEl.textContent = getNurturingDays();
        marimoSizeEl.textContent = state.marimoSize;

        const scale = state.marimoSize / 100;
        marimoEl.style.transform = `scale(${scale})`;

        const degradation = Math.min(days / MAX_DEGRADE_DAYS, 1);
        const r = Math.floor(160 - (160 - 139) * degradation);
        const g = Math.floor(216 - (216 - 69) * degradation);
        const b = Math.floor(239 - (239 - 19) * degradation);
        aquariumEl.style.backgroundColor = `rgb(${r}, ${g}, ${b})`;

        marimoEl.classList.toggle('withered', isWithered);
        resetBtn.classList.toggle('hidden', !isWithered);
        waterChangeBtn.classList.toggle('hidden', isWithered);
    }

    // --- デバッグパートのロジック ---
    function handleDebugToggle() {
        debugControls.classList.toggle('hidden', !debugSwitch.checked);
    }

    function handleDebugDateChange() {
        if (!debugDateEl.value) return;
        state.lastWaterChange = new Date(debugDateEl.value).toISOString();
        saveState();
        renderMarimo();
        alert(`水換え日を ${debugDateEl.value} に変更しました。`);
    }

    // --- 初期化処理 ---
    function init() {
        loadState();
        populateEmotionTags();
        renderDiaryLog();
        renderMarimo();
        handleDebugToggle();

        diaryForm.addEventListener('submit', handleDiarySubmit);
        emotionTagsContainerEl.addEventListener('click', handleEmotionTagClick);
        diaryLogEl.addEventListener('click', handleCopyDiary);
        copyAllBtn.addEventListener('click', handleCopyAllDiaries);
        waterChangeBtn.addEventListener('click', handleWaterChange);
        resetBtn.addEventListener('click', handleReset);
        debugSwitch.addEventListener('change', handleDebugToggle);
        debugApplyBtn.addEventListener('click', handleDebugDateChange);
    }

    // アプリケーション開始
    init();
});