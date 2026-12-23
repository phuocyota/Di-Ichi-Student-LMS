import LessonHomeworkPage from "./portal/homework/LessonHomeworkPage.jsx";
import React, { useSyncExternalStore } from "react";
import LessonLibrary from "./library/LessonLibrary.jsx";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Header from "./components/layout/Header.jsx";
import BottomNavigation from "./components/layout/BottomNavigation.jsx";
import HomePage from "./pages/HomePage.jsx";
import CoursesPage from "./pages/CoursesPage.jsx";
import LessonsPage from "./pages/LessonsPage.jsx";
import ClassLessonPlanPage from "./pages/ClassLessonPlans.jsx";
import ElearningLesson from "./elearning/ElearningLessons.jsx";
import HomeworkPage from "./pages/HomeworkPage.jsx";
import QuizPage from "./pages/QuizPage.jsx";
import OnlinePage from "./pages/OnlinePage.jsx";
import MaterialsPage from "./pages/MaterialsPage.jsx";
import ProgressPage from "./pages/ProgressPage.jsx";
import CertificatesPage from "./pages/CertificatesPage.jsx";
import AchievementsPage from "./pages/AchievementsPage.jsx";
import ClassroomPage from "./pages/ClassroomPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import GuidePage from "./pages/GuidePage.jsx";
import { getAccessToken, subscribeAuth } from "./auth/authStorage.js";
import { PortalProvider } from "./portal/PortalContext.jsx";

function App() {
  const location = useLocation();
  const accessToken = useSyncExternalStore(subscribeAuth, getAccessToken);

  if (location.pathname === "/login") {
    return <LoginPage />;
  }

  if (!accessToken) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (location.pathname.startsWith("/online/")) {
    return (
      <Routes key={accessToken}>
        <Route path="/online/:scheduleId" element={<ClassroomPage />} />
      </Routes>
    );
  }

  const player =
    /^\/(lessons\/plans\/[^/]+|elearning\/[^/]+|homework\/[^/]+\/lesson)\/?$/.test(
      location.pathname,
    );
  return (
    <div className={player ? "" : "student-shell"}>
      <PortalProvider key={accessToken}>
        <div className="text-copy">
          {!player && <Header />}
          <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-5 sm:px-6 lg:px-8">
            <div key={location.pathname}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/courses" element={<CoursesPage />} />
                <Route path="/courses/:courseId" element={<CoursesPage />} />
                <Route path="/lessons" element={<LessonsPage />} />
                <Route
                  path="/lessons/plans/:planId"
                  element={<ClassLessonPlanPage />}
                />
                <Route
                  path="/elearning/:courseId"
                  element={<ElearningLesson />}
                />
                <Route path="/lesson-library" element={<LessonLibrary />} />
                <Route path="/homework" element={<HomeworkPage />} />
                <Route
                  path="/homework/:homeworkId/lesson"
                  element={<LessonHomeworkPage />}
                />
                <Route path="/quiz" element={<QuizPage />} />
                <Route path="/quiz/:quizId" element={<QuizPage />} />
                <Route path="/quiz/:quizId/take" element={<QuizPage />} />
                <Route path="/online" element={<OnlinePage />} />
                <Route path="/materials" element={<MaterialsPage />} />
                <Route path="/progress" element={<ProgressPage />} />
                <Route path="/certificates" element={<CertificatesPage />} />
                <Route path="/achievements" element={<AchievementsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/huong-dan" element={<GuidePage />} />
              </Routes>
            </div>
          </main>
          {!player && <BottomNavigation />}
        </div>
      </PortalProvider>
    </div>
  );
}

export default App;
