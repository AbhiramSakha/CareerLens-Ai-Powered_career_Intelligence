# CareerLens — AI-Powered Career Intelligence Platform

<p align="center">
  <strong>Turn Your Career Aspirations Into an Actionable Roadmap.</strong>
</p>

<p align="center">
  An intelligent career development platform designed to help individuals understand their professional potential, identify skill gaps, discover relevant opportunities, and prepare confidently for their next career move.
</p>

<p align="center">
  <a href="https://careerlens-self.vercel.app/"><strong>🚀 Live Demo</strong></a> •
  <a href="https://github.com/AbhiramSakha/CareerLens-Ai-Powered_career_Intelligence"><strong>📂 GitHub Repository</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=white" alt="React"/>
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/Vite-7-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite"/>
  <img src="https://img.shields.io/badge/Supabase-Backend-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase"/>
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS"/>
</p>

---

## 📌 Overview

**CareerLens** is an AI-powered career intelligence application built to make career planning more structured, personalized, and data-driven.

Navigating today's competitive job market requires more than just a resume. Candidates need to understand industry expectations, evaluate their current capabilities, recognize missing skills, and continuously improve their professional profiles.

CareerLens brings these career development activities together in one platform.

From resume management and job matching to skill-gap analysis, personalized learning roadmaps, and interview preparation, CareerLens aims to provide a unified experience for career growth.

### 🎯 Vision

To empower students, job seekers, and professionals with intelligent tools that transform career uncertainty into clear, actionable steps.

---

## ✨ Key Features

### 1. 📄 Resume Management
- Upload and manage resumes.
- Maintain a history of previous resume submissions.
- Organize professional documents in one place.

### 2. 🎯 Intelligent Job Matching
- Explore job-matching functionality.
- Identify opportunities aligned with professional profiles.
- Support more focused career exploration.

### 3. 🧠 Skill Gap Analysis
- Evaluate existing skills against career requirements.
- Identify areas that require improvement.
- Understand skills needed for targeted career paths.

### 4. 🗺️ Personalized Career Roadmaps
- Access structured career development roadmaps.
- Organize learning and professional development goals.
- Follow a more systematic approach to career growth.

### 5. 🎤 Interview Preparation
- Practice interview-related activities.
- Access interview preparation sessions.
- Review previous interview sessions.

### 6. 📊 Career Analytics
- Access a dedicated analytics dashboard.
- Track career-related information.
- View insights that support informed career decisions.

### 7. 🔐 Secure User Authentication
- User registration and login.
- Protected application routes.
- Forgot-password and password-reset workflows.
- Authentication state management.

### 8. ⚙️ Personalized User Experience
- Dedicated user profile.
- Account settings.
- Centralized dashboard and navigation.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js 18 |
| Programming Language | TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Backend / Database Services | Supabase |
| Authentication | Supabase integration |
| Routing | React Router |
| Form Management | React Hook Form |
| Animations | Framer Motion |
| Charts & Visualization | Recharts |
| Icons | Lucide React |
| Code Quality | ESLint |

---

## 🏗️ Application Architecture

CareerLens follows a modular frontend architecture with dedicated pages, reusable components, authentication context, and backend service integration.

```text
CareerLens/
│
├── public/
│
├── src/
│   ├── components/
│   │   └── common/
│   │
│   ├── context/
│   │   └── AuthContext
│   │
│   ├── layouts/
│   │   └── AppLayout
│   │
│   ├── pages/
│   │   ├── LandingPage
│   │   ├── LoginPage
│   │   ├── RegisterPage
│   │   ├── DashboardPage
│   │   ├── ResumeUploadPage
│   │   ├── ResumeHistoryPage
│   │   ├── JobMatchingPage
│   │   ├── SkillGapPage
│   │   ├── RoadmapPage
│   │   ├── InterviewPrepPage
│   │   ├── InterviewSessionPage
│   │   ├── InterviewHistoryPage
│   │   ├── ApplicationsPage
│   │   ├── AnalyticsPage
│   │   ├── ProfilePage
│   │   └── SettingsPage
│   │
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
│
├── supabase/
│   └── functions/
│       └── ai-service/
│
├── package.json
├── vite.config.ts
├── tailwind.config.js
└── tsconfig.json
```

*Note: This is a high-level representation of the repository's application modules, not an exhaustive file listing.*

---

## 🚀 Getting Started

Follow these instructions to run CareerLens locally.

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/) (LTS recommended)
- npm
- [Git](https://git-scm.com/)
- A Supabase account

### 1. Clone the Repository

```bash
git clone https://github.com/AbhiramSakha/CareerLens-Ai-Powered_career_Intelligence.git
```

### 2. Navigate to the Project

```bash
cd CareerLens-Ai-Powered_career_Intelligence
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory.

Configure the Supabase project credentials required by the application.

```env
# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Use the exact variable names referenced in your Supabase client configuration. If your local source uses different names, update this example accordingly.

**Security Note:** Never expose service-role keys, private API keys, or other backend secrets in frontend environment variables. Store sensitive credentials in Supabase Edge Function secrets.

### 5. Configure Supabase

1. Create a Supabase project.
2. Configure the required authentication settings.
3. Set up the database schema and policies required by the application.
4. Configure the required Edge Function secrets.
5. Deploy and configure the `ai-service` Edge Function.

Refer to the [Supabase Documentation](https://supabase.com/docs) for setup guidance.

### 6. Start the Development Server

```bash
npm run dev
```

Open the local URL displayed in your terminal, typically:

```text
http://localhost:5173
```

---

## 📦 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build production application |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint checks |
| `npm run typecheck` | Run TypeScript type checking |

---

## 🔒 Security & Authentication

CareerLens uses an authentication context and protected routes to manage access to application features.

The application includes:

- Registration and login pages.
- Protected dashboard routes.
- Password recovery and reset pages.
- Supabase-based backend integration.

For production deployments, configure appropriate Supabase Row Level Security (RLS) policies and secure backend secrets.

---

## 📸 Screenshots & Demo

Explore the application:

**Live Application:** https://careerlens-self.vercel.app/

> Screenshots can be added here to showcase the landing page, dashboard, resume management, skill-gap analysis, and interview preparation experience.

<!-- Add screenshots to a repository folder and replace these placeholders.

![CareerLens Landing Page](screenshots/landing-page.png)

![CareerLens Dashboard](screenshots/dashboard.png)

![CareerLens Analytics](screenshots/analytics.png)

-->

---

## 🌐 Deployment

The application has a live deployment hosted on Vercel.

**Live URL:** https://careerlens-self.vercel.app/

For your own deployment:

1. Import the GitHub repository into Vercel.
2. Configure the required environment variables.
3. Connect the required Supabase services.
4. Set the build command to `npm run build`.
5. Set the output directory to `dist`.
6. Deploy the application.

---

## 🔮 Future Enhancements

Potential areas for further development include:

- Advanced AI-powered resume evaluation.
- Personalized job recommendations.
- Intelligent career-path predictions.
- Integration with external job platforms.
- Enhanced interview feedback and performance analysis.
- Learning resource recommendations.
- Advanced career analytics and progress tracking.

---

## 🤝 Contributing

Contributions, suggestions, and feedback are welcome!

1. Fork this repository.
2. Create a feature branch.

```bash
git checkout -b feature/your-feature-name
```

3. Commit your changes.

```bash
git commit -m "Add: your feature description"
```

4. Push your branch.

```bash
git push origin feature/your-feature-name
```

5. Open a Pull Request.

---

## 👨‍💻 Author

**Abhiram Sakha**

Computer Science & Engineering | Full-Stack Development | AI & Machine Learning

- GitHub: [@AbhiramSakha](https://github.com/AbhiramSakha)
- LinkedIn: [Abhiram Sakha](https://www.linkedin.com/in/sakha-abhiram-60b138289/)
- Portfolio: [Personal Portfolio](https://portfoliosakhabhiram.netlify.app)

---

## ⭐ Support

If you find CareerLens interesting or useful, consider giving this repository a **star ⭐** on GitHub.

Your support and feedback help encourage continued development and improvement.

---

<p align="center">
  <strong>CareerLens — See Your Potential. Build Your Future.</strong>
</p>

<p align="center">
  Built with ❤️ by Abhiram Sakha
</p>
