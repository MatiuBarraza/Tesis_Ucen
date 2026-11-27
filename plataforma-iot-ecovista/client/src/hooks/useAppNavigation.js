import { useNavigate, useLocation } from 'react-router-dom';

export function useAppNavigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const canGoBack = location.key !== 'default';

  const goBack = () => {
    if (canGoBack) navigate(-1);
    else navigate('/panel');
  };

  const goHome = () => navigate('/panel');
  const goDashboard = () => navigate('/panel');

  return { goBack, goHome, goDashboard, canGoBack, navigate, location };
}
