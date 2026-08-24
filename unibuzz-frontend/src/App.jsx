import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import AppLayout from "./components/layout/AppLayout";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Home from "./pages/Home";
import AddPost from "./pages/AddPost";
import LatestHappenings from "./pages/LatestHappenings";
import Communities from "./pages/Communities";
import CreateCommunity from "./pages/CreateCommunity";
import ManageCommunity from "./pages/ManageCommunity";
import Marketplace from "./pages/Marketplace";
import Chat from "./pages/Chat";
import DM from "./pages/DM";
import Settings from "./pages/Settings";
import About from "./pages/About";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        <Route element={<AppLayout />}>
          <Route path="/home" element={<Home />} />
          <Route path="/add-post" element={<AddPost />} />
          <Route path="/happenings" element={<LatestHappenings />} />
          <Route path="/communities" element={<Communities />} />
          <Route path="/communities/create" element={<CreateCommunity />} />
          <Route path="/communities/manage" element={<ManageCommunity />} />
          <Route path="/marketplace" element={<Marketplace />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/about" element={<About />} />
        </Route>

        <Route element={<AppLayout showRightSidebar={false} />}>
          <Route path="/chat" element={<Chat />} />
          <Route path="/dm" element={<DM />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
