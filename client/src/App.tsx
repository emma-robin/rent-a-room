import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MainBar from './components/navbar';
import Home from './pages/Homepage';
import Properties from './pages/RentAHouse';
import SharedHomes from './pages/RentARoom';
import HMORooms from './pages/HMORooms';
import Housemates from './pages/Housemates';
import ChatPage from './pages/ChatPage';
import Chat from './pages/Chat';
import Account from './pages/Dashboard';
import Register from './pages/SignUp';
import LogIn from './pages/LogIn';
import PropertyDetail from './pages/RentAHouseDetailPage';
import SharedHomeDetail from './pages/RentARoomDetailPage';
import HMORoomsDetail from './pages/HMORoomsDetailPage';
import HousemateDetail from './pages/HousemateDetailPage';

function App() {
  return (
    <BrowserRouter>
      <MainBar />
      <main className="container py-4">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/listings" element={<Properties />} />
          <Route path="/listings/:id" element={<PropertyDetail />} />
          <Route path="/sharedhomes" element={<SharedHomes />} />
          <Route path="/sharedhomes/:id" element={<SharedHomeDetail />} />
          <Route path="/hmorooms" element={<HMORooms />} />
          <Route path="/hmorooms/:id" element={<HMORoomsDetail />} />
          <Route path="/housemates" element={<Housemates />} />
          <Route path="/housemates/:id" element={<HousemateDetail />} />
          <Route path="/chats" element={<ChatPage />}>
          <Route path=":id" element={<Chat />} /></Route>
          <Route path="/account" element={<Account />} />
          <Route path="/register" element={<Register />} />
            <Route path="/login" element={<LogIn />} />
          

        </Routes>
        </main>
        </BrowserRouter>
  );
}

export default App;

