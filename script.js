// ====== Firebase 設定 (請替換為您的設定) ======
// 請至 Firebase Console (https://console.firebase.google.com/) 建立專案
// 並取得您的 Firebase SDK 設定碼，貼在下方：
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    databaseURL: "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// 嘗試初始化 Firebase，若設定不正確會捕捉錯誤並使用本地計數
let db;
try {
    if (firebaseConfig.apiKey !== "YOUR_API_KEY" && window.firebase) {
        firebase.initializeApp(firebaseConfig);
        db = firebase.database();
        console.log("Firebase 初始化成功");
    } else {
        console.warn("尚未設定 Firebase 或以本地檔案開啟，按讚互動功能僅在本地生效。");
    }
} catch (error) {
    console.error("Firebase 初始化失敗:", error);
}

document.addEventListener('DOMContentLoaded', () => {
    
    // ====== 0. 主題切換 (暗/亮/系統) ======
    const themeSelect = document.getElementById('theme-select');
    
    const applyTheme = (theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('preferredTheme', theme);
    };

    // 載入儲存的主題或預設為 system
    const savedTheme = localStorage.getItem('preferredTheme') || 'system';
    themeSelect.value = savedTheme;
    applyTheme(savedTheme);

    themeSelect.addEventListener('change', (e) => {
        applyTheme(e.target.value);
    });

    // ====== 1. 標題設定 ======
    const titleText = document.getElementById('activity-title');
    const titleInput = document.getElementById('title-input');
    
    // 讀取 localStorage 標題
    const savedTitle = localStorage.getItem('activityTitle');
    if (savedTitle) {
        titleText.textContent = savedTitle;
        titleInput.value = savedTitle;
    }

    titleInput.addEventListener('input', (e) => {
        const text = e.target.value || '歡迎參加本次活動';
        titleText.textContent = text;
        localStorage.setItem('activityTitle', text);
    });

    // ====== 2. 跑馬燈 ======
    const mqContainer = document.getElementById('marquee-container');
    const mqText = document.getElementById('marquee-text');
    const mqTextInput = document.getElementById('mq-text-input');
    const mqColorInput = document.getElementById('mq-color-input');
    const mqBgInput = document.getElementById('mq-bg-input');
    const mqSpeedInput = document.getElementById('mq-speed-input');
    const mqUpdateBtn = document.getElementById('mq-update-btn');

    // 載入儲存的設定
    const loadMarqueeSettings = () => {
        try {
            const settings = JSON.parse(localStorage.getItem('marqueeSettings')) || {
                text: '歡迎來到本次活動！ 🚀🌟 準備好開始了嗎？',
                color: '#ffffff',
                bg: '#ff5722',
                speed: 15
            };
            
            mqText.textContent = settings.text;
            mqTextInput.value = settings.text;
            
            mqText.style.color = settings.color;
            mqColorInput.value = settings.color;
            
            mqContainer.style.backgroundColor = settings.bg;
            mqBgInput.value = settings.bg;
            
            mqText.style.animationDuration = `${settings.speed}s`;
            mqSpeedInput.value = settings.speed;
        } catch (e) {
            console.error("載入跑馬燈設定失敗", e);
        }
    };

    loadMarqueeSettings();

    // 即時更新跑馬燈邏輯
    const applyMarqueeSettings = (forceResetAnimation = false) => {
        const text = mqTextInput.value || ' '; // 避免全空
        const color = mqColorInput.value || '#ffffff';
        const bg = mqBgInput.value || '#ff5722';
        const speed = parseInt(mqSpeedInput.value) || 15;

        const settings = { text, color, bg, speed };
        
        mqText.textContent = settings.text;
        mqText.style.color = settings.color;
        mqContainer.style.backgroundColor = settings.bg;
        
        // 只有在按下按鈕或速度改變時才重置動畫，避免打字時跑馬燈不斷閃爍重置
        const currentDuration = mqText.style.animationDuration;
        if (forceResetAnimation || currentDuration !== `${settings.speed}s`) {
            mqText.style.animation = 'none';
            void mqText.offsetWidth; // 強制瀏覽器重繪
            mqText.style.animation = `marquee ${settings.speed}s linear infinite`;
        }
        
        localStorage.setItem('marqueeSettings', JSON.stringify(settings));
    };

    // 支援即時更新 (輸入時立刻反應)
    mqTextInput.addEventListener('input', () => applyMarqueeSettings(false));
    mqColorInput.addEventListener('input', () => applyMarqueeSettings(false));
    mqBgInput.addEventListener('input', () => applyMarqueeSettings(false));
    mqSpeedInput.addEventListener('change', () => applyMarqueeSettings(true));

    // 按鈕手動更新
    mqUpdateBtn.addEventListener('click', () => applyMarqueeSettings(true));

    // ====== 3. 倒數計時器 ======
    const timerDisplay = document.getElementById('timer-display');
    const timerMin = document.getElementById('timer-min');
    const timerSec = document.getElementById('timer-sec');
    const startBtn = document.getElementById('timer-start');
    const stopBtn = document.getElementById('timer-stop');
    const resetBtn = document.getElementById('timer-reset');
    
    let timerInterval;
    let totalSeconds = 0;
    let isRunning = false;

    const updateTimerDisplay = () => {
        const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
        const s = (totalSeconds % 60).toString().padStart(2, '0');
        timerDisplay.textContent = `${m}:${s}`;
    };

    const syncSecondsFromInputs = () => {
        const m = parseInt(timerMin.value) || 0;
        const s = parseInt(timerSec.value) || 0;
        totalSeconds = m * 60 + s;
        updateTimerDisplay();
    };

    // 當使用者修改輸入框時，同步更新顯示的時間 (前提是沒有在倒數中)
    timerMin.addEventListener('input', () => { if (!isRunning) syncSecondsFromInputs(); });
    timerSec.addEventListener('input', () => { if (!isRunning) syncSecondsFromInputs(); });

    startBtn.addEventListener('click', () => {
        if (isRunning) return;
        
        // 確保如果歸零了，重新抓取輸入框的數值
        if (totalSeconds <= 0) {
            syncSecondsFromInputs();
        }

        if (totalSeconds > 0) {
            isRunning = true;
            timerMin.disabled = true; // 倒數時鎖定輸入
            timerSec.disabled = true;
            
            timerInterval = setInterval(() => {
                totalSeconds--;
                updateTimerDisplay();
                
                if (totalSeconds <= 0) {
                    clearInterval(timerInterval);
                    isRunning = false;
                    timerMin.disabled = false; // 解除鎖定
                    timerSec.disabled = false;
                    setTimeout(() => {
                        alert('⏰ 時間到！');
                    }, 100);
                }
            }, 1000);
        }
    });

    stopBtn.addEventListener('click', () => {
        clearInterval(timerInterval);
        isRunning = false;
        timerMin.disabled = false;
        timerSec.disabled = false;
    });

    resetBtn.addEventListener('click', () => {
        clearInterval(timerInterval);
        isRunning = false;
        timerMin.disabled = false;
        timerSec.disabled = false;
        syncSecondsFromInputs(); // 重置回輸入框設定的時間
    });

    // 初始化顯示
    syncSecondsFromInputs();

    // ====== 4. YouTube 影片 ======
    const ytUrlInput = document.getElementById('yt-url');
    const ytLoadBtn = document.getElementById('yt-load-btn');
    const ytIframe = document.getElementById('yt-iframe');

    ytUrlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') ytLoadBtn.click();
    });

    ytLoadBtn.addEventListener('click', () => {
        const url = ytUrlInput.value.trim();
        let videoId = '';
        
        // 支援多種 YouTube 網址格式的強大解析 (包含 Shorts, Live, embed, 一般網址 等)
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/|live\/)([^#&?]*).*/;
        const match = url.match(regExp);

        if (match && match[2].length === 11) {
            videoId = match[2];
        } else if (url.length === 11) {
            // 若使用者直接輸入 11 碼的影片 ID
            videoId = url;
        }

        if (videoId) {
            ytIframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1`;
        } else {
            alert('無法解析！請貼上正確的 YouTube 影片網址。\n例如：https://www.youtube.com/watch?v=...');
        }
    });

    // ====== 5. 隨機抽號碼 ======
    const randStart = document.getElementById('rand-start');
    const randEnd = document.getElementById('rand-end');
    const randExclude = document.getElementById('rand-exclude');
    const randCount = document.getElementById('rand-count');
    const randUnique = document.getElementById('rand-unique');
    const randBtn = document.getElementById('rand-btn');
    const randResult = document.getElementById('rand-result');
    const randClearBtn = document.getElementById('rand-clear-btn');
    const randHistoryDisplay = document.getElementById('rand-history');

    let drawnHistory = [];

    const updateHistoryDisplay = () => {
        randHistoryDisplay.textContent = `已抽出 (${drawnHistory.length}): ${drawnHistory.length > 0 ? drawnHistory.join(', ') : '無'}`;
    };

    randBtn.addEventListener('click', () => {
        const min = parseInt(randStart.value);
        const max = parseInt(randEnd.value);
        const count = parseInt(randCount.value) || 1;
        const excludeStrs = randExclude.value.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
        
        if (min >= max) {
            alert('結束值必須大於起始值！');
            return;
        }

        let pool = [];
        for (let i = min; i <= max; i++) {
            if (!excludeStrs.includes(i)) {
                // 如果勾選避免重複，且已經抽過，就排除
                if (randUnique.checked && drawnHistory.includes(i)) {
                    continue;
                }
                pool.push(i);
            }
        }

        if (pool.length < count) {
            alert(`剩餘可抽號碼數量不足！ (需抽取 ${count} 個，但只剩餘 ${pool.length} 個)`);
            return;
        }

        // 隨機抽取
        let results = [];
        for (let i = 0; i < count; i++) {
            const randIndex = Math.floor(Math.random() * pool.length);
            results.push(pool[randIndex]);
            pool.splice(randIndex, 1); // 移除已抽中的，確保單次抽獎不會抽出重複號碼
        }

        // 顯示結果與動畫
        randResult.innerHTML = '';
        results.forEach(num => {
            const span = document.createElement('span');
            span.className = 'result-number';
            span.textContent = num;
            randResult.appendChild(span);
            drawnHistory.push(num);
        });

        updateHistoryDisplay();
    });

    randClearBtn.addEventListener('click', () => {
        if(confirm('確定要清除所有抽獎紀錄嗎？')) {
            drawnHistory = [];
            updateHistoryDisplay();
            randResult.innerHTML = '--';
        }
    });

    // ====== 6. 互動打賞區 (Firebase 同步) ======
    const btnLike = document.getElementById('btn-like');
    const btnStar = document.getElementById('btn-star');
    const btnRocket = document.getElementById('btn-rocket');
    
    const countLike = document.getElementById('count-like');
    const countStar = document.getElementById('count-star');
    const countRocket = document.getElementById('count-rocket');

    // 本地備用計數器
    const localCounts = { like: 0, star: 0, rocket: 0 };

    const animateButton = (btn) => {
        btn.classList.remove('anim-burst');
        void btn.offsetWidth; // trigger reflow
        btn.classList.add('anim-burst');
    };

    const showRocketAnimation = () => {
        const rocket = document.createElement('div');
        rocket.textContent = '🚀';
        rocket.className = 'floating-rocket';
        rocket.style.left = `${Math.random() * 80 + 10}vw`; // 隨機 X 位置 (10% ~ 90%)
        document.body.appendChild(rocket);
        
        setTimeout(() => {
            rocket.remove();
        }, 1500);
    };

    const handleInteraction = (type, btnElement) => {
        animateButton(btnElement);
        if (type === 'rocket') showRocketAnimation();

        if (db) {
            // Firebase 交易更新
            const refPath = db.ref(`interactions/${type}`);
            refPath.transaction((currentValue) => {
                return (currentValue || 0) + 1;
            });
        } else {
            // 本地 fallback
            localCounts[type]++;
            document.getElementById(`count-${type}`).textContent = localCounts[type];
        }
    };

    btnLike.addEventListener('click', () => handleInteraction('like', btnLike));
    btnStar.addEventListener('click', () => handleInteraction('star', btnStar));
    btnRocket.addEventListener('click', () => handleInteraction('rocket', btnRocket));

    // 監聽 Firebase 變化
    if (db) {
        ['like', 'star', 'rocket'].forEach(type => {
            const refPath = db.ref(`interactions/${type}`);
            refPath.on('value', (snapshot) => {
                const val = snapshot.val() || 0;
                document.getElementById(`count-${type}`).textContent = val;
            });
        });
    }

});
