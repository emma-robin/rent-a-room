import { Nav, Navbar, Container, Button} from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function MainBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    
      <Navbar id="navbar"  data-bs-theme="rent-a-room" expand="lg">
        <Container>
                  <Navbar.Brand as={Link} to="/">
          <img
            src="/logo.png"
            alt="Rent-a-Room logo"
            height="100vw"
            className="me-4"
          />
        </Navbar.Brand>
         <Nav className="me-auto">
      <Nav.Link as={Link} to="/listings">
            Rent A House
          </Nav.Link>
          <Nav.Link as={Link} to="/sharedhomes">
            Rent A Room
          </Nav.Link>
           <Nav.Link as={Link} to="/hmorooms">
            Rent A HMO Room
          </Nav.Link>
          <Nav.Link as={Link} to="/housemates">
            Find Housemates
          </Nav.Link>
           <Nav.Link as={Link} to="/chats">
            Your Chats
          </Nav.Link>
          <Nav.Link as={Link} to="/dashboard">
            Your Dashboard
          </Nav.Link>
            {user ? (
            <>
              
              <Button className='ms-2' variant="light" size="sm" onClick={handleLogout}>
                Log out
              </Button>
            </>
          ) : (
            <Nav.Link as={Link} to="/login">Log In</Nav.Link>
          )}
          
        </Nav>
      </Container>
      </Navbar>
 
  );
}

export default MainBar;