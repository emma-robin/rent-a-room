import { Nav, Navbar, Container, Button } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Notification from './notification';

function MainBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <Navbar id="navbar" data-bs-theme="rent-a-room" expand="lg" className="py-2">
      <Container className="align-items-center">
        <Navbar.Brand as={Link} to="/" className="py-0 ms-3">
          <img
            src="/logo.png"
            alt="Rent-a-Room logo"
            height="100vh"
            className="me-3"
          />
        </Navbar.Brand>

        <Nav className="ms-auto flex-column align-items-start me-4">
          <Nav.Link as={Link} to="/listings" className="px-2" style={{paddingTop:'0.2em',paddingBottom:'0.2em'}}>
            Rent A House
          </Nav.Link>
          <Nav.Link as={Link} to="/sharedhomes" className="px-2" style={{paddingTop:'0.2em',paddingBottom:'0.2em'}}>
            Rent A Room
          </Nav.Link>
          <Nav.Link as={Link} to="/hmorooms" className="px-2" style={{paddingTop:'0.2em',paddingBottom:'0.2em'}}>
            Rent A HMO Room
          </Nav.Link>
        </Nav>

        <Nav className="flex-column align-items-start me-4" >
          <Nav.Link as={Link} to="/housemates" className="px-2" style={{paddingTop:'0.2em',paddingBottom:'0.2em'}}>
            Find Housemates
          </Nav.Link>
          <Nav.Link as={Link} to="/dashboard" className="px-2" style={{ paddingTop: '0.2em', paddingBottom: '0.2em' }}>
            Your Dashboard
          </Nav.Link>
          <Nav.Link
            as={Link}
            to="/chats"
            className="px-2 d-inline-flex align-items-center gap-1" style={{paddingTop:'0.2em',paddingBottom:'0.2em'}}
          >
            <span>Your Chats</span>
            <Notification />
          </Nav.Link>
        </Nav>

        <Nav className="align-items-center">
          {user ? (
            <Button
              variant="outline-light"
              size="sm"
              className="px-3 py-1"
              onClick={handleLogout}
            >
              Log out
            </Button>
          ) : (
            <Nav.Link as={Link} to="/login" className="py-1 px-2">
              Log In
            </Nav.Link>
          )}
        </Nav>
      </Container>
    </Navbar>
  );
}

export default MainBar;