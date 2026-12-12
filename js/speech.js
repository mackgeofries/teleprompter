"use strict";

var SR = (function () {
    var commonWords = ['and', 'it', 'the', 'is', 'a', 'are', 'this', 'that', 'as', 'but', 'if', 'or', 'to', 'of', 'in', 'for', 'on', 'with', 'you', 'your'];
    var wordSpans = [];
    var currentWordIndex = 0;
    var rawText = '';
    var recognition = null;
    var srRunning = false;
    var triedLocalFallback = false;
    var LOOKAHEAD_WINDOW = 18;

    var DEFAULT_SCRIPT = "This voice activated teleprompter listens to your voice and scrolls automatically when you press play. It works in Chrome and Edge browsers on Windows, Mac, and Android, making script recording fast, easy, and smooth.\n\nHOW TO USE: After reading these instructions, select all and delete them, then paste your own script directly into this window—or click the folder icon in the top bar to load a .txt file. Once your script is ready, press the Play button to start voice-activated scrolling.\n\nCLICK TO REWIND: Click any word at any time (even while actively recording) to immediately jump or rewind the teleprompter back to that exact spot.";

    var statusEl = document.getElementById("sr-status");
    var showStatus = function (msg, isError, showAutoScrollBtn) {
        if (!statusEl) return;
        statusEl.innerHTML = '';
        var span = document.createElement('span');
        span.textContent = msg;
        span.style.color = isError ? "#ff8a80" : "#add8e6";
        statusEl.appendChild(span);

        if (showAutoScrollBtn) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = 'Use Timed Auto-Scroll';
            btn.onclick = function () {
                stopSR();
                if (typeof start_timed_scroll === 'function') {
                    start_timed_scroll();
                }
            };
            statusEl.appendChild(btn);
        }
        statusEl.style.display = "inline-flex";
    };
    var hideStatus = function () {
        if (statusEl) statusEl.style.display = "none";
    };

    var normalizeWord = function (word) {
        var match = word.match(/[a-zA-Z0-9']+/g);
        return match ? match.join('').toLowerCase() : '';
    };

    var teleprompterEl = document.getElementById("teleprompter");

    teleprompterEl.addEventListener("input", function () {
        if (!srRunning) {
            rawText = teleprompterEl.innerText;
            localStorage.setItem("words", rawText);
        }
    }, false);

    var escapeHtml = function (str) {
        return str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    };

    var renderWords = function () {
        if (!rawText || !rawText.trim()) {
            rawText = localStorage.getItem("words") || DEFAULT_SCRIPT;
        }
        localStorage.setItem("words", rawText);

        var lines = rawText.replace(/\r\n/g, '\n').split('\n');
        var htmlParts = [];
        var idx = 0;

        for (var l = 0; l < lines.length; l++) {
            var tokens = lines[l].split(/\s+/);
            for (var t = 0; t < tokens.length; t++) {
                var token = tokens[t];
                if (!token) continue;
                var clean = normalizeWord(token);
                htmlParts.push(
                    '<span class="word" data-index="' + idx + '" data-word="' + clean + '">' +
                    escapeHtml(token) + '</span>'
                );
                idx++;
            }
            if (l < lines.length - 1) {
                htmlParts.push('<br />');
            }
        }

        teleprompterEl.innerHTML = htmlParts.join(' ');
        wordSpans = Array.prototype.slice.call(teleprompterEl.querySelectorAll('.word'));
        bindWordClicks();
    };

    var bindWordClicks = function () {
        for (var i = 0; i < wordSpans.length; i++) {
            wordSpans[i].addEventListener('click', function (e) {
                e.stopPropagation();
                var clickedIndex = parseInt(this.getAttribute('data-index'), 10);
                jumpToIndex(clickedIndex, true);
            });
        }
    };

    var jumpToIndex = function (targetIndex, forceJump) {
        if (isNaN(targetIndex) || targetIndex < 0 || targetIndex >= wordSpans.length) return;

        if (!forceJump) {
            if (targetIndex < currentWordIndex || targetIndex > currentWordIndex + LOOKAHEAD_WINDOW) {
                return;
            }
        }

        currentWordIndex = targetIndex;
        var targetSpan = wordSpans[targetIndex];

        for (var i = 0; i < wordSpans.length; i++) {
            var span = wordSpans[i];
            span.classList.remove('current-word');
            if (i < currentWordIndex) {
                span.classList.add('highlighted');
            } else {
                span.classList.remove('highlighted');
            }
        }
        targetSpan.classList.add('current-word');

        var rect = targetSpan.getBoundingClientRect();
        var targetTop = rect.top + window.pageYOffset - (window.innerHeight / 3);
        window.scrollTo({
            top: Math.max(0, targetTop),
            behavior: 'smooth'
        });

        var article = document.getElementsByTagName('article')[0];
        if (article && article.scrollHeight > article.clientHeight) {
            var articleTarget = targetSpan.offsetTop - (window.innerHeight / 3);
            article.scrollTo({
                top: Math.max(0, articleTarget),
                behavior: 'smooth'
            });
        }
    };

    var findNextMatch = function (spokenWords) {
        if (!spokenWords || spokenWords.length === 0 || wordSpans.length === 0) return -1;

        var lastSpoken = spokenWords[spokenWords.length - 1];
        var prevSpoken = spokenWords.length > 1 ? spokenWords[spokenWords.length - 2] : '';

        var searchStart = currentWordIndex;
        var searchEnd = Math.min(wordSpans.length - 1, currentWordIndex + LOOKAHEAD_WINDOW);

        if (prevSpoken && lastSpoken) {
            for (var i = searchStart; i <= searchEnd; i++) {
                var wCurr = wordSpans[i].getAttribute('data-word');
                var wPrev = i > 0 ? wordSpans[i - 1].getAttribute('data-word') : '';
                if (wCurr === lastSpoken && wPrev === prevSpoken) {
                    return i;
                }
            }
        }

        if (lastSpoken.length > 2 && commonWords.indexOf(lastSpoken) === -1) {
            for (var j = searchStart; j <= searchEnd; j++) {
                if (wordSpans[j].getAttribute('data-word') === lastSpoken) {
                    return j;
                }
            }
        }

        return -1;
    };

    var launchRecognition = function (useLocal) {
        var SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognitionAPI();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        if (useLocal && 'processLocally' in recognition) {
            recognition.processLocally = true;
        }

        recognition.onstart = function () {
            var offlineNote = (typeof navigator !== 'undefined' && navigator.onLine === false)
                ? 'Listening (Offline)...'
                : 'Listening...';
            showStatus(offlineNote, false, false);
        };

        recognition.onend = function () {
            if (srRunning) {
                try {
                    recognition.start();
                } catch (e) {}
            }
        };

        recognition.onerror = function (event) {
            if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
                showStatus('Mic blocked: Allow Microphone in address bar.', true, true);
                srRunning = false;
            } else if (event.error === 'network') {
                // Only switch to explicit processLocally if standard recognition failed on network
                if (!triedLocalFallback && 'processLocally' in recognition) {
                    triedLocalFallback = true;
                    try { recognition.abort(); } catch (e) {}
                    launchRecognition(true);
                } else {
                    srRunning = false;
                    showStatus('Offline speech unavailable.', true, true);
                }
            } else if (event.error === 'language-not-supported') {
                if (useLocal) {
                    // Try standard recognition without processLocally flag first
                    try { recognition.abort(); } catch (e) {}
                    launchRecognition(false);
                } else {
                    srRunning = false;
                    showStatus('Offline speech pack not installed.', true, true);
                }
            } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
                showStatus('Mic error: ' + event.error, true, true);
            }
        };

        recognition.onresult = function (event) {
            for (var i = event.resultIndex; i < event.results.length; ++i) {
                var transcript = event.results[i][0].transcript.trim();
                if (!transcript) continue;

                showStatus('Heard: "' + transcript.slice(-35) + '"', false, false);

                var tokens = transcript.split(/\s+/).map(normalizeWord).filter(Boolean);
                var matchIdx = findNextMatch(tokens);
                if (matchIdx !== -1) {
                    jumpToIndex(matchIdx, false);
                }
            }
        };

        try {
            recognition.start();
        } catch (e) {
            showStatus('Could not start mic: ' + e.message, true, true);
        }
    };

    var startSR = function () {
        if (window.location.protocol === 'file:') {
            showStatus('Mic blocked on file:// URLs.', true, true);
            return;
        }

        var SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognitionAPI) {
            showStatus('Speech Recognition unsupported in this browser.', true, true);
            return;
        }

        rawText = teleprompterEl.innerText;
        renderWords();
        if (currentWordIndex >= wordSpans.length) {
            currentWordIndex = 0;
        }
        jumpToIndex(currentWordIndex, true);

        srRunning = true;
        triedLocalFallback = false;
        // Always launch standard recognition first so Chrome uses its local SODA engine natively
        launchRecognition(false);
    };

    var stopSR = function () {
        srRunning = false;
        hideStatus();
        if (recognition) {
            try {
                recognition.stop();
            } catch (e) {}
        }
    };

    var resetPosition = function () {
        currentWordIndex = 0;
        renderWords();
        jumpToIndex(0, true);
    };

    var loadText = function (newText) {
        if (!newText || !newText.trim()) return;
        rawText = newText;
        currentWordIndex = 0;
        renderWords();
        jumpToIndex(0, true);
    };

    rawText = localStorage.getItem("words") || DEFAULT_SCRIPT;
    renderWords();

    return {
        start: startSR,
        stop: stopSR,
        reset: resetPosition,
        loadText: loadText,
        showStatus: showStatus,
        hideStatus: hideStatus
    };
})();
