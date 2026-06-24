// ========== إعداداتك ==========
const BOT_TOKEN = '8216447354:AAGg6buoYWBdrNmObTlxTkFcy_nAalOff1Y';
const CHANNEL = 'YaserLive';            // بدون @
const YOUTUBE = 'https://youtube.com/@yaserfun';
// ==============================

// عند تحميل الصفحة
window.addEventListener('DOMContentLoaded', () => {
    setupOverlay();
    loadMatches();
});

// ----- شاشة الاشتراك -----
function setupOverlay() {
    const overlay = document.getElementById('welcomeOverlay');
    const subBtn = document.getElementById('subscribeBtn');
    const enterBtn = document.getElementById('enterBtn');
    const mainApp = document.getElementById('mainApp');

    subBtn.href = YOUTUBE;
    subBtn.addEventListener('click', (e) => {
        e.preventDefault();
        window.open(YOUTUBE, '_blank');
        subBtn.disabled = true;
        subBtn.textContent = '✅ تم فتح القناة';
        document.getElementById('timerHint').textContent = 'تم تفعيل زر الدخول';
        setTimeout(() => {
            enterBtn.disabled = false;
        }, 2000);
    });

    enterBtn.addEventListener('click', () => {
        overlay.style.display = 'none';
        mainApp.classList.remove('hidden');
    });
}

// ----- جلب المباريات من القناة المثبتة -----
async function loadMatches() {
    const container = document.getElementById('matchesContainer');
    container.innerHTML = '<p style="color:#94a3b8; text-align:center; width:100%;">⏳ جاري تحميل المباريات...</p>';

    try {
        const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getChat?chat_id=@${CHANNEL}`);
        const data = await res.json();

        if (!data.ok) throw new Error('لم يتم الوصول للقناة');

        const pinned = data.result.pinned_message;
        if (!pinned || !pinned.text) {
            container.innerHTML = '<p style="color:#94a3b8; text-align:center; width:100%;">لا توجد رسالة مثبتة</p>';
            return;
        }

        const lines = pinned.text.split('\n').filter(line => line.includes('|'));
        const matches = lines.map(line => {
            const parts = line.split('|').map(s => s.trim());
            return {
                team1: parts[0] || 'غير معروف',
                team2: parts[1] || 'غير معروف',
                url: parts[2] || '',
                time: parts[3] || '--:--',
                status: parts[4] || 'قادمًا'
            };
        });

        renderMatches(matches);
    } catch (err) {
        console.error(err);
        container.innerHTML = '<p style="color:#f87171; text-align:center; width:100%;">❌ تعذر تحميل المباريات</p>';
    }
}

// ----- عرض البطاقات -----
function renderMatches(matches) {
    const container = document.getElementById('matchesContainer');
    container.innerHTML = '';

    if (matches.length === 0) {
        container.innerHTML = '<p style="color:#94a3b8; text-align:center; width:100%;">لا توجد مباريات اليوم</p>';
        return;
    }

    matches.forEach(m => {
        const card = document.createElement('div');
        card.className = 'match-card';
        const isLive = m.status === 'مباشر';
        card.innerHTML = `
            <div class="teams">${m.team1} × ${m.team2}</div>
            <div class="time">🕒 ${m.time}</div>
            <span class="status ${isLive ? 'status-live' : 'status-upcoming'}">${isLive ? '🔴 مباشر' : '🟡 ' + m.status}</span>
        `;
        card.addEventListener('click', () => playStream(m.url, m.status));
        container.appendChild(card);
    });
}

// ----- تشغيل البث عبر HLS -----
let hls = null;

function playStream(url, status) {
    const video = document.getElementById('videoPlayer');
    const msg = document.getElementById('streamMessage');

    if (hls) {
        hls.destroy();
        hls = null;
    }

    if (!url || url === 'لا يوجد رابط' || status !== 'مباشر') {
        video.style.display = 'none';
        msg.style.display = 'block';
        msg.innerHTML = status === 'مباشر' ? '<span>❌</span> رابط البث غير متوفر' : '<span>⏳</span> المباراة لم تبدأ بعد';
        return;
    }

    msg.style.display = 'none';
    video.style.display = 'block';

    if (Hls.isSupported()) {
        hls = new Hls();
        hls.loadSource(url);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => video.play());
        hls.on(Hls.Events.ERROR, (event, data) => {
            if (data.fatal) {
                if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
                    hls.startLoad();
                } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
                    hls.recoverMediaError();
                } else {
                    hls.destroy();
                }
            }
        });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = url;
        video.play();
    } else {
        alert('المتصفح لا يدعم تشغيل هذا النوع من البث');
    }
}