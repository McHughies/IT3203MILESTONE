/* IT 3203 Milestone 2: quiz logic.
   The script tracks time, reads form controls, grades answers, and displays feedback. */
(() => {
  "use strict";

  const QUIZ_SECONDS = 10 * 60;
  const PASSING_SCORE = 7;
  const form = document.getElementById("security-quiz");
  const timerDisplay = document.getElementById("timer");
  const progressText = document.getElementById("progress-text");
  const progressFill = document.getElementById("progress-fill");
  const resultsPanel = document.getElementById("results");
  const answerReview = document.getElementById("answer-review");
  const retakeButton = document.getElementById("retake");
  const resetButton = document.getElementById("reset-quiz");

  // Each question stores its accepted answer and an explanation for review.
  const questions = [
    { id: "q1", type: "text", answer: ["authentication"], display: "Authentication",
      explanation: "Authentication verifies the identity of a user or system." },
    { id: "q2", type: "radio", answer: ["B"], display: "B. Injection",
      explanation: "Injection happens when untrusted input is interpreted as part of a command or query." },
    { id: "q3", type: "text", answer: ["mfa", "multifactor authentication", "multi-factor authentication"], display: "MFA (multifactor authentication)",
      explanation: "MFA uses two or more independent verification factors." },
    { id: "q4", type: "radio", answer: ["B"], display: "B. Which resources or actions an authenticated user may access",
      explanation: "Authorization determines what an authenticated identity is allowed to do." },
    { id: "q5", type: "checkbox", answer: ["A", "B"], display: "A and B. Use a unique password and enable MFA",
      explanation: "Unique passwords and MFA strengthen account protection. Reusing or sharing passwords increases risk." },
    { id: "q6", type: "radio", answer: ["A"], display: "A. A weakness in design, implementation, or configuration that could be exploited",
      explanation: "A vulnerability is a weakness that may be exploited by a threat." },
    { id: "q7", type: "radio", answer: ["B"], display: "B. Using parameterized database queries",
      explanation: "Parameterized queries keep data separate from executable query instructions." },
    { id: "q8", type: "checkbox", answer: ["A", "C", "D"], display: "A, C, and D. Exposed debug features, outdated components, and missing permission checks",
      explanation: "Exposed debugging, vulnerable dependencies, and missing access checks can create security weaknesses." },
    { id: "q9", type: "radio", answer: ["C"], display: "C. Trick people into sharing information or taking a harmful action",
      explanation: "Phishing uses deceptive messages or websites to manipulate people." },
    { id: "q10", type: "radio", answer: ["B"], display: "B. Using multiple layers of security so one control is not the only protection",
      explanation: "Defense in depth combines safeguards so the failure of one control does not remove all protection." }
  ];

  let secondsRemaining = QUIZ_SECONDS;
  let timerInterval = null;
  let startedAt = Date.now();
  let submitted = false;

  // Return the selected values for a question, regardless of its form-control type.
  function getResponse(question) {
    if (question.type === "text") {
      return document.getElementById(question.id).value.trim();
    }
    return Array.from(form.querySelectorAll(`[name="${question.id}"]:checked`))
      .map(control => control.value);
  }

  function hasResponse(question) {
    const response = getResponse(question);
    return Array.isArray(response) ? response.length > 0 : response.length > 0;
  }

  // Update the answered count and progress bar as the user works.
  function updateProgress() {
    const answered = questions.filter(hasResponse).length;
    progressText.textContent = `${answered} of ${questions.length} answered`;
    progressFill.style.width = `${answered / questions.length * 100}%`;
  }

  function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2, "0")}`;
  }

  function startTimer() {
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      // Recalculate from the clock; background tabs can throttle intervals.
      secondsRemaining = Math.max(0, QUIZ_SECONDS - Math.floor((Date.now() - startedAt) / 1000));
      timerDisplay.textContent = formatTime(secondsRemaining);
      if (secondsRemaining <= 60) timerDisplay.classList.add("timer-warning");
      if (secondsRemaining <= 0) {
        clearInterval(timerInterval);
        submitQuiz(true);
      }
    }, 1000);
  }

  // Exact set matching prevents extra incorrect checkbox choices from earning credit.
  function isCorrect(question, response) {
    if (question.type === "text") {
      const normalized = response.toLowerCase().replace(/\s+/g, " ");
      return question.answer.includes(normalized);
    }
    const selected = [...response].sort();
    const expected = [...question.answer].sort();
    return selected.length === expected.length &&
      selected.every((value, index) => value === expected[index]);
  }

  function displayResponse(question, response) {
    if (Array.isArray(response)) {
      if (response.length === 0) return "No answer selected";
      return response.map(value => {
        const label = form.querySelector(`[name="${question.id}"][value="${value}"]`);
        return label ? label.parentElement.textContent.trim() : value;
      }).join("; ");
    }
    return response || "No answer entered";
  }

  function submitQuiz(timeExpired = false) {
    if (submitted) return;
    submitted = true;
    clearInterval(timerInterval);

    const elapsed = Math.min(QUIZ_SECONDS, Math.floor((Date.now() - startedAt) / 1000));
    let score = 0;
    answerReview.innerHTML = "";

    questions.forEach((question, index) => {
      const response = getResponse(question);
      const correct = isCorrect(question, response);
      if (correct) score += 1;

      const item = document.createElement("li");
      item.className = correct ? "review-item correct" : "review-item incorrect";

      const title = document.createElement("h3");
      title.textContent = `Question ${index + 1}: ${correct ? "Correct" : "Incorrect"}`;
      const yourAnswer = document.createElement("p");
      yourAnswer.textContent = `Your answer: ${displayResponse(question, response)}`;
      const correctAnswer = document.createElement("p");
      correctAnswer.textContent = `Correct answer: ${question.display}`;
      const explanation = document.createElement("p");
      explanation.textContent = question.explanation;

      item.append(title, yourAnswer, correctAnswer, explanation);
      answerReview.appendChild(item);
    });

    const passed = score >= PASSING_SCORE;
    document.getElementById("result-heading").innerHTML =
      `<p class="eyebrow">QUIZ COMPLETE</p><h1 class="${passed ? "pass-text" : "fail-text"}">${passed ? "You passed!" : "Keep practicing"}</h1><p>${timeExpired ? "The 10-minute time limit was reached. " : ""}${passed ? "You met the passing score." : "You did not reach the passing score of 70%."}</p>`;
    document.getElementById("score-total").textContent = `${score} / ${questions.length} (${score * 10}%)`;
    document.getElementById("time-spent").textContent = formatTime(elapsed);
    resultsPanel.hidden = false;
    form.hidden = true;
    resultsPanel.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
  }

  // Form changes update progress without reloading the page.
  form.addEventListener("input", updateProgress);
  form.addEventListener("change", updateProgress);
  form.addEventListener("submit", event => {
    event.preventDefault();
    submitQuiz(false);
  });

  // Reset clears the form, results, timer state, and progress indicator.
  function resetQuiz() {
    clearInterval(timerInterval);
    submitted = false;
    secondsRemaining = QUIZ_SECONDS;
    startedAt = Date.now();
    timerDisplay.textContent = formatTime(QUIZ_SECONDS);
    timerDisplay.classList.remove("timer-warning");
    progressText.textContent = "0 of 10 answered";
    progressFill.style.width = "0%";
    resultsPanel.hidden = true;
    form.hidden = false;
    answerReview.innerHTML = "";
    startTimer();
  }

  form.addEventListener("reset", () => {
    // The browser clears form controls after the reset event; update progress next.
    setTimeout(updateProgress, 0);
  });
  function restartQuiz() {
    form.reset();
    resetQuiz();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  retakeButton.addEventListener("click", restartQuiz);
  resetButton.addEventListener("click", restartQuiz);

  updateProgress();
  startTimer();
})();
