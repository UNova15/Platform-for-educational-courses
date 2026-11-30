import { useState } from 'react';
import { BrowserRouter, Navigate, Outlet, Routes, Route } from 'react-router-dom';
import { getAccount } from './api/profile';
import Header from './components/layout/Header/Header';
import Footer from './components/layout/Footer/Footer';
import Profile from './pages/Profile';
import CourseStatistics from './pages/CourseStatistics';
import CourseProgram from './pages/CourseProgram';
import LessonPlayer from './pages/LessonPlayer';
import HomePage from './pages/HomePage/HomePage';
import LoginModal from './components/modals/LoginModal/LoginModal';
import RegistrationModal from './components/modals/RegistrationModal/RegistrationModal';
import PasswordResetModal from './components/modals/PasswordResetModal/PasswordResetModal';
import Container from './components/layout/Container/Container';
import CourseCreatePage from './pages/CourseCreatePage/CourseCreatePage';
import CourseEditorPage from './pages/CourseEditorPage/CourseEditorPage';

function App() {
  const account = getAccount();
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isRegistrationModalOpen, setIsRegistrationModalOpen] = useState(false);
  const [isPasswordResetModalOpen, setIsPasswordResetModalOpen] = useState(false);

  function handleOpenLoginModal() {
    setIsLoginModalOpen(true);
  }

  function handleCloseLoginModal() {
    setIsLoginModalOpen(false);
  }

  function handleOpenRegistrationModal() {
    setIsLoginModalOpen(false);
    setIsRegistrationModalOpen(true);
  }

  function handleCloseRegistrationModal() {
    setIsRegistrationModalOpen(false);
  }

  function handleOpenPasswordResetModal() {
    setIsLoginModalOpen(false);
    setIsPasswordResetModalOpen(true);
  }

  function handleClosePasswordResetModal() {
    setIsPasswordResetModalOpen(false);
  }

  function handleSwitchToLogin() {
    setIsRegistrationModalOpen(false);
    setIsPasswordResetModalOpen(false);
    setIsLoginModalOpen(true);
  }

  return (
    <BrowserRouter>
      <div className="app" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Header account={account} onLoginClick={handleOpenLoginModal} />

        <main style={{ flex: 1 }}>
          <Routes>
            <Route path="/course/create" element={<CourseCreatePage />} />
            <Route path="/course/edit/:courseId" element={<CourseEditorPage />} />
            <Route
              element={
                <Container>
                  <Outlet />
                </Container>
              }
            >
              <Route
                path="/"
                element={<HomePage account={account} onLoginClick={handleOpenLoginModal} />}
              />
              <Route path="/profile" element={<Profile onLoginClick={handleOpenLoginModal} />} />
              <Route path="/stats/:courseId" element={<CourseStatistics />} />
              <Route
                path="/program/:courseId/:mode?"
                element={<CourseProgram account={account} onLoginClick={handleOpenLoginModal} />}
              />
              <Route path="/lesson/:courseId/:kind/:itemId" element={<LessonPlayer />} />
              {['/stats', '/program', '/lesson'].map((path) => (
                <Route key={path} path={path} element={<Navigate to="/profile" replace />} />
              ))}
            </Route>
          </Routes>
        </main>

        <Footer />

        <LoginModal
          isOpen={isLoginModalOpen}
          onClose={handleCloseLoginModal}
          onSwitchToRegistration={handleOpenRegistrationModal}
          onSwitchToPasswordReset={handleOpenPasswordResetModal}
        />

        <RegistrationModal
          isOpen={isRegistrationModalOpen}
          onClose={handleCloseRegistrationModal}
          onSwitchToLogin={handleSwitchToLogin}
        />

        <PasswordResetModal
          isOpen={isPasswordResetModalOpen}
          onClose={handleClosePasswordResetModal}
          onSwitchToLogin={handleSwitchToLogin}
        />
      </div>
    </BrowserRouter>
  );
}

export default App;
