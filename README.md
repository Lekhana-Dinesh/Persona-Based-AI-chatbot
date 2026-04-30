# Mentor Chat

Persona-Based AI Chatbot built as a Scaler Academy assignment using Next.js, Tailwind CSS, and the Google GenAI SDK for Gemini.

Live Demo: Replace this placeholder with the deployed Vercel URL before final submission

GitHub Repo: https://github.com/Lekhana-Dinesh/Persona-Based-AI-chatbot

## Assignment Summary

This project simulates conversations with three Scaler-inspired mentor personas:

- Anshuman Singh
- Abhimanyu Saxena
- Kshitij Mishra

The chatbot is designed as an educational simulation based on publicly available information and classroom context. It does not claim to be the real individuals.
Persona prompts were grounded using public Scaler-related information, public talk/profile context, and class-message style patterns provided by the student; the app does not claim to represent the real individuals.

## Features

- [x] Real Gemini API integration
- [x] API key loaded from environment variables
- [x] Three distinct persona system prompts
- [x] Few-shot prompting inside every persona prompt
- [x] Internal reasoning instruction inside every persona prompt
- [x] Persona switcher with conversation reset
- [x] Active persona clearly highlighted
- [x] Suggestion chips for quick-start questions
- [x] Typing indicator during API calls
- [x] Graceful API error handling
- [x] Responsive chat UI for mobile and desktop
- [x] Vercel-ready Next.js App Router structure

## Tech Stack

- Next.js App Router
- JavaScript
- Tailwind CSS
- Google GenAI SDK (`@google/genai`)
- Vercel deployment target

## Project Structure

```text
app/
  api/
    chat/
      route.js
  globals.css
  layout.jsx
  page.jsx
lib/
  personas.js
public/
.env.example
.gitignore
README.md
prompts.md
reflection.md
```

## Local Setup

1. Clone the repository.
2. Install dependencies:

```bash
npm install
```

3. Create a local environment file:

```bash
cp .env.example .env.local
```

If you are on Windows PowerShell, you can use:

```powershell
Copy-Item .env.example .env.local
```

4. Add your Gemini API key to `.env.local`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

5. Start the development server:

```bash
npm run dev
```

6. Open `http://localhost:3000`

## Deployment on Vercel

1. Push this repository to GitHub.
2. Import the project into Vercel.
3. Add the environment variable `GEMINI_API_KEY` in the Vercel project settings.
4. Deploy the app.
5. Replace the live demo placeholder in this README with the deployed URL.

The app uses Gemini through a secure backend route in `app/api/chat/route.js`, so the API key stays on the server and is never exposed to the browser.

## Screenshots

### Home Screen
![Home Screen](public/home-screenshot.png)

### Working Chat Example
![Working Chat Example](public/working-example-screenshot.png)

### Persona Reset / Switch Example
![Persona Reset / Switch Example](public/reset-screenshot.png)

## Assignment Compliance Checklist

- [x] Working app architecture with frontend and backend route
- [x] Real LLM API call through Gemini SDK
- [x] Environment-based API key handling
- [x] Three persona-specific system prompts
- [x] Minimum three few-shot examples per persona
- [x] Persona description, values, communication style, output rules, and constraints in each prompt
- [x] Persona change resets the conversation and prompt context
- [x] Typing indicator and API error messaging
- [x] `README.md`, `prompts.md`, `reflection.md`, and `.env.example`
- [x] Suitable structure for Vercel deployment

## Important Note

This chatbot is an AI educational simulation inspired by publicly available information about the named mentors and founders. It should not be interpreted as the real person speaking or endorsing every response.
