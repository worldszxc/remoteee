import React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useState } from "react";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Characters from "./pages/Characters";
import Timeline from "./pages/Timeline";
import Worldview from "./pages/Worldview";
import OcSubmissionForm from "./components/character/OcSubmissionForm";
import Admin from "./pages/Admin";
import AdminSettings from "./pages/AdminSettings";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import TimelineView from "./components/timeline/TimelineView";
import WorldviewSystem from "./components/worldview/WorldviewSystem";
import { AuthProvider } from "./contexts/AuthContext";
import { useAdmin } from "./hooks/useAdmin";
import { CharacterStatusNotification } from "./components/notifications/CharacterStatusNotification";

const queryClient = new QueryClient();

const AppContent = () => {
  const { isAdmin } = useAdmin();

  return (
    <Layout isAdmin={isAdmin}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/characters" element={<Characters />} />
        <Route path="/timeline" element={<Timeline />} />
        <Route path="/worldview" element={<Worldview />} />
        <Route path="/submit-oc" element={<OcSubmissionForm />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/admin/settings" element={<AdminSettings />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <CharacterStatusNotification />
    </Layout>
  );
};

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              <Route path="/auth" element={<Auth />} />
              <Route path="/*" element={<AppContent />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
