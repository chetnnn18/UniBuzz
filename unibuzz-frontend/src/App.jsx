import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { lazy, Suspense } from "react";

import AppLayout from "./components/layout/AppLayout";
import ProtectedRoute from "./auth/ProtectedRoute";
import { useAuth } from "./auth/useAuth";

const Login = lazy(() => import("./pages/Login"));
const Signup = lazy(() => import("./pages/Signup"));
const Home = lazy(() => import("./pages/Home"));
const AddPost = lazy(() => import("./pages/AddPost"));
const LatestHappenings = lazy(() => import("./pages/LatestHappenings"));
const Communities = lazy(() => import("./pages/Communities"));
const CreateCommunity = lazy(() => import("./pages/CreateCommunity"));
const ManageCommunity = lazy(() => import("./pages/ManageCommunity"));
const Marketplace = lazy(() => import("./pages/Marketplace"));
const Chat = lazy(() => import("./pages/Chat"));
const DM = lazy(() => import("./pages/DM"));
const Settings = lazy(() => import("./pages/Settings"));
const About = lazy(() => import("./pages/About"));
const SearchResults = lazy(() => import("./pages/SearchResults"));
const PostDetail = lazy(() => import("./pages/PostDetail"));

export default function App() {
  const { user } = useAuth();
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="min-h-screen grid place-items-center text-muted-300">Loading UniBuzz...</div>}>
      <Routes>
        <Route path="/" element={<Navigate to={user ? "/home" : "/login"} replace />} />
        <Route path="/login" element={user ? <Navigate to="/home" replace /> : <Login />} />
        <Route path="/signup" element={user ? <Navigate to="/home" replace /> : <Signup />} />

        <Route element={<ProtectedRoute />}>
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
          <Route path="/search" element={<SearchResults />} />
          <Route path="/posts/:id" element={<PostDetail />} />
          </Route>

          <Route element={<AppLayout showRightSidebar={false} />}>
          <Route path="/chat" element={<Chat />} />
          <Route path="/dm" element={<DM />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
