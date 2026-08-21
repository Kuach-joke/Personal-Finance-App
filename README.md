# || Joke'z personal finance app solution ||

This project is a responsive personal finance dashboard built as a solution to the [Personal finance app challenge on Frontend Mentor](https://www.frontendmentor.io/challenges/personal-finance-app-JfjtZgyMt1). It gives users a clear overview of their current balance, income, expenses, savings pots, budgets, transactions, and recurring bills in one organized interface.

The app includes transaction search, sorting, category filtering, and pagination, along with interactive budget and savings-pot workflows such as creating, editing, deleting, adding money, and withdrawing money. It uses a shared JavaScript data layer to load and format the finance data, while responsive layouts, keyboard-friendly interactions, visible focus states, and reduced-motion support make the experience adaptable and accessible across devices.

## Table of contents

- [Overview](#overview)
  - [The challenge](#the-challenge)
  - [Screenshot](#screenshot)
  - [Links](#links)
- [My process](#my-process)
  - [Built with](#built-with)
  - [What I learned](#what-i-learned)
  - [Continued development](#continued-development)
  - [Useful resources](#useful-resources)
  - [AI Collaboration](#ai-collaboration)
- [Author](#author)
- [Acknowledgments](#acknowledgments)

## Overview

### The challenge

Users should be able to:

- See all of the personal finance app data at-a-glance on the overview page
- View all transactions on the transactions page with pagination for every ten transactions
- Search, sort, and filter transactions
- Create, read, update, delete (CRUD) budgets and saving pots
- View the latest three transactions for each budget category created
- View progress towards each pot
- Add money to and withdraw money from pots
- View recurring bills and the status of each for the current month
- Search and sort recurring bills
- Receive validation messages if required form fields aren't completed
- Navigate the whole app and perform all actions using only their keyboard
- View the optimal layout for the interface depending on their device's screen size
- See hover and focus states for all interactive elements on the page
- **Bonus**: Save details to a database (build the project as a full-stack app)
- **Bonus**: Create an account and log in (add user authentication to the full-stack app)

### Screenshot

![Project-Screenshot.png](starter-code/assets/images/Project-Screenshot.png)

### Links

- Solution URL: [Coming soon when pushed to Github](https://your-solution-url.com)
- Live Site URL: [Coming soon once this project is Live](https://your-live-site-url.com)

## My process

### Built with

- Semantic HTML5 markup
- Flexbox
- CSS Grid
- CSS custom properties - Mobile-first workflow

### What I learned

This project helped me practise building a multi-page interface with shared behaviour and a single source of truth for the app's data.

#### Creating a reusable data layer

I learned how to fetch the data once, cache the result, and expose formatting and lookup helpers that can be reused by every page. Keeping these responsibilities in one module made the page scripts smaller and kept currency and date formatting consistent.

```js
let FinanceData = (() => {
  let cache = null;

  async function load() {
    if (cache) return cache;
    const res = await fetch("./data.json");
    cache = await res.json();
    return cache;
  }

  return { load, formatCurrency, formatDate };
})();
```

#### Using event delegation for dynamic UI

Because several pages render or update markup dynamically, I learned to attach shared listeners to `document` and find the relevant control with `closest()`. This lets modal and menu behaviour continue working after the DOM changes without registering a new listener for every generated element.

```js
document.addEventListener("click", (e) => {
  handleDropdownTrigger(e);
  handleModalOpen(e);
  handleModalClose(e);
});

function handleModalClose(e) {
  const closer = e.target.closest("[data-close-modal]");
  if (!closer) return;

  const overlay = closer.closest(".modal-overlay");
  if (overlay) closeModal(overlay);
}
```

#### Deriving meaningful financial information

I learned to calculate values from the transaction data instead of hard-coding what the interface displays. For example, budget spending is filtered by category, limited to the current period, and reduced into a total before it is rendered.

```js
function spendByCategory(transactions, category, period) {
  return transactions
    .filter((transaction) => {
      const date = new Date(transaction.date);
      return (
        transaction.category === category &&
        transaction.amount < 0 &&
        date.getMonth() === period.month &&
        date.getFullYear() === period.year
      );
    })
    .reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0);
}
```

#### Building responsive and accessible interactions

I strengthened my understanding of mobile-first responsive CSS, reusable custom properties, visible keyboard focus states, reduced-motion preferences, and accessible navigation patterns such as skip links and `aria-current`.

```css
:focus-visible {
  outline: 2px solid var(--color-green);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

### Continued development

There are several areas I would like to continue developing in future projects:

- **Full-stack persistence:** Connect the interface to a database so that budgets, pots, and transactions are saved between sessions instead of being loaded from a static JSON file.
- **Authentication and security:** Add account creation and login, then learn more about securely managing sessions, protecting user data, and authorizing access to personal financial information.
- **Automated testing:** Build unit tests for the data and calculation helpers, along with end-to-end tests for important workflows such as creating a budget, updating a pot, and filtering transactions.
- **State management:** Refine how shared state and updates are coordinated across the multi-page experience, especially as CRUD features and server communication become more complex.
- **Accessibility testing:** Continue testing keyboard navigation and screen-reader output with real assistive technologies, not just semantic markup and visible focus styles.
- **Performance and progressive enhancement:** Explore how to reduce unnecessary rendering and improve loading states while keeping the core finance features usable on a wide range of devices and connections.

### Useful resources

- [MDN: Event bubbling](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling) - This helped me understand event delegation and why shared document-level handlers can support controls added to the page dynamically.
- [MDN: Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API) - I used this reference while loading the JSON data asynchronously and creating a reusable data layer for the different pages.
- [MDN: CSS media queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries/Using_media_queries) - This was useful when creating responsive layouts that adapt the sidebar, navigation, cards, and content grids to different screen sizes.
- [MDN: Accessibility](https://developer.mozilla.org/en-US/docs/Web/Accessibility) - This helped me think about semantic HTML, keyboard navigation, visible focus states, skip links, and reduced-motion preferences throughout the app.
- [Frontend Mentor challenge](https://www.frontendmentor.io/challenges/personal-finance-app-JfjtZgyMt1) - The design files, requirements, and responsive layouts provided the foundation for building the finance dashboard and checking the project against the expected user experience.

### AI Collaboration

I used GitHub Copilot as a development assistant while working through this project. I remained responsible for the design decisions, implementation, and final review of the code.

- **How I used it:** I used Copilot to discuss implementation approaches, explain unfamiliar JavaScript and CSS patterns, help identify bugs, and suggest improvements for responsive layouts, accessibility, data handling, and reusable UI behaviour.
- **What worked well:** It was especially useful for brainstorming alternatives, quickly checking assumptions, and reviewing small pieces of logic such as event delegation, data filtering, modal interactions, and responsive CSS.
- **What I learned:** AI suggestions still need to be tested against the actual codebase. Some suggestions can assume a different project structure, overlook edge cases, or sound correct without matching the challenge requirements, so I treated Copilot as a collaborator and reviewer rather than a replacement for understanding and testing the code.

## Author

- Website - [Joke wizzo](https://www.wizzoviz.tech/)
- Twitter - [Stillwizzo](https://x.com/stillwizzo)
- LinkedIn - [Kuach John](https://www.linkedin.com/in/kuach-john-565ab62aa/)
- Frontend Mentor - [Kuach-joke](https://www.frontendmentor.io/profile/Kuach-joke)

## Acknowledgments

Thanks to the Frontend Mentor team for creating the Personal finance app challenge and providing a realistic design brief to work from.

I am also grateful to the creators of the MDN Web Docs resources that helped me understand event delegation, the Fetch API, responsive media queries, and accessibility practices.

Finally, thanks to Claude Ai & GitHub Copilot for supporting my development process through brainstorming, code review, and debugging discussions. The final implementation and project decisions remain my own.
