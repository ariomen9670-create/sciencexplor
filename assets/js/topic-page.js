/* ScienceXplor — Topic detail interactive knowledge check & reading progress */
(function () {
  'use strict';

  var STORAGE_KEY = 'sciencexplor_completed_modules_v1';
  var topicId = document.body.getAttribute('data-topic-id');
  var allTopics = Array.isArray(window.SCIENCEXPLOR_TOPICS) ? window.SCIENCEXPLOR_TOPICS : [];
  var topic = allTopics.find(function (item) {
    return item.id === topicId;
  });

  var progressBar = document.getElementById('reading-progress');
  var menuToggleBtn = document.getElementById('menu-toggle');
  var mobileDrawer = document.getElementById('mobile-drawer');
  var quizListEl = document.getElementById('quiz-list');
  var quizStatusEl = document.getElementById('quiz-status');
  var quizScoreEl = document.getElementById('quiz-score');
  var quizRetryBtn = document.getElementById('quiz-retry');

  function loadCompletedIds() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function markTopicCompleted(id) {
    if (!id) return;
    var existing = loadCompletedIds();
    if (existing.indexOf(id) !== -1) return;
    var updated = existing.concat([id]);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (_err) {
      /* Storage may be unavailable in restricted contexts */
    }
  }

  function updateReadingProgress() {
    if (!progressBar) return;
    var docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var pct = Math.max(0, Math.min(100, (window.scrollY / docHeight) * 100));
    progressBar.style.width = pct.toFixed(1) + '%';
  }

  function bindNavigation() {
    if (!menuToggleBtn || !mobileDrawer) return;
    var setOpen = function (open) {
      mobileDrawer.classList.toggle('is-open', open);
      menuToggleBtn.setAttribute('aria-expanded', String(open));
      menuToggleBtn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    };
    menuToggleBtn.addEventListener('click', function () {
      setOpen(!mobileDrawer.classList.contains('is-open'));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileDrawer.classList.contains('is-open')) {
        setOpen(false);
        menuToggleBtn.focus();
      }
    });
  }

  function appendQuizMark(btn, label) {
    var mark = document.createElement('span');
    mark.className = 'quiz-mark';
    mark.textContent = label;
    btn.appendChild(mark);
  }

  function renderQuiz() {
    if (!topic || !quizListEl) return;

    var quizItems = topic.quiz;
    var answered = new Array(quizItems.length).fill(null);

    function updateSummary() {
      var answeredCount = answered.filter(function (v) { return v !== null; }).length;
      var correctCount = answered.filter(function (v) { return v === true; }).length;

      if (quizStatusEl) {
        quizStatusEl.textContent = answeredCount + ' / ' + quizItems.length + ' answered';
      }
      if (quizScoreEl) {
        quizScoreEl.textContent = '';
        if (answeredCount === quizItems.length) {
          var prefix = document.createTextNode('Final score: ');
          var strong = document.createElement('strong');
          strong.textContent = correctCount + ' / ' + quizItems.length;
          var suffix = document.createTextNode(
            correctCount === quizItems.length
              ? ' — Module mastered and saved!'
              : ' — Review explanations above or retry.'
          );
          quizScoreEl.appendChild(prefix);
          quizScoreEl.appendChild(strong);
          quizScoreEl.appendChild(suffix);
          if (correctCount >= 2) {
            markTopicCompleted(topic.id);
          }
        } else {
          quizScoreEl.textContent = 'Answer all ' + quizItems.length + ' questions to record module progress.';
        }
      }
    }

    quizListEl.textContent = '';

    quizItems.forEach(function (qItem, qIdx) {
      var card = document.createElement('article');
      card.className = 'quiz-item';

      var prompt = document.createElement('p');
      prompt.className = 'quiz-question';
      prompt.textContent = (qIdx + 1) + '. ' + qItem.question;
      card.appendChild(prompt);

      var optionsWrap = document.createElement('div');
      optionsWrap.className = 'quiz-options';
      optionsWrap.setAttribute('role', 'group');
      optionsWrap.setAttribute('aria-label', 'Question ' + (qIdx + 1) + ' choices');

      var feedback = document.createElement('p');
      feedback.className = 'quiz-feedback';
      feedback.setAttribute('aria-live', 'polite');
      feedback.hidden = true;

      var buttons = qItem.options.map(function (optText, optIdx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-option';
        var labelSpan = document.createElement('span');
        labelSpan.textContent = optText;
        btn.appendChild(labelSpan);

        btn.addEventListener('click', function () {
          if (answered[qIdx] !== null) return;
          var isCorrect = optIdx === qItem.answerIndex;
          answered[qIdx] = isCorrect;

          buttons.forEach(function (b, idx) {
            b.disabled = true;
            if (idx === qItem.answerIndex) {
              b.classList.add('is-correct');
              appendQuizMark(b, '✓ Correct');
            } else if (idx === optIdx && !isCorrect) {
              b.classList.add('is-wrong');
              appendQuizMark(b, '✗ Selected');
            }
          });

          var correctLabel = qItem.options[qItem.answerIndex];
          feedback.textContent =
            (isCorrect ? 'Correct: ' : 'Not quite (correct answer: ' + correctLabel + '): ') +
            qItem.explanation;
          feedback.hidden = false;
          updateSummary();
        });
        optionsWrap.appendChild(btn);
        return btn;
      });

      card.appendChild(optionsWrap);
      card.appendChild(feedback);
      quizListEl.appendChild(card);
    });

    updateSummary();
  }

  bindNavigation();
  renderQuiz();
  updateReadingProgress();

  window.addEventListener('scroll', updateReadingProgress, { passive: true });
  if (quizRetryBtn) {
    quizRetryBtn.addEventListener('click', renderQuiz);
  }
})();
