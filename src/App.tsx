import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import InventoryList from "@/pages/InventoryList";
import InventoryForm from "@/pages/InventoryForm";
import StockInForm from "@/pages/StockInForm";
import SalesList from "@/pages/SalesList";
import Checkout from "@/pages/Checkout";
import MemberList from "@/pages/MemberList";
import MemberDetail from "@/pages/MemberDetail";
import MemberForm from "@/pages/MemberForm";
import FishingOverview from "@/pages/FishingOverview";
import FishingOpen from "@/pages/FishingOpen";
import FishingSettle from "@/pages/FishingSettle";
import CatchList from "@/pages/CatchList";
import CatchForm from "@/pages/CatchForm";
import SystemConfig from "@/pages/SystemConfig";
import RecipeList from "@/pages/RecipeList";
import RecipeDetail from "@/pages/RecipeDetail";
import RecipeForm from "@/pages/RecipeForm";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/inventory" element={<InventoryList />} />
          <Route path="/inventory/new" element={<InventoryForm />} />
          <Route path="/inventory/:id/edit" element={<InventoryForm />} />
          <Route path="/inventory/stock-in" element={<StockInForm />} />
          <Route path="/sales" element={<SalesList />} />
          <Route path="/sales/checkout" element={<Checkout />} />
          <Route path="/members" element={<MemberList />} />
          <Route path="/members/new" element={<MemberForm />} />
          <Route path="/members/:id" element={<MemberDetail />} />
          <Route path="/fishing" element={<FishingOverview />} />
          <Route path="/fishing/open" element={<FishingOpen />} />
          <Route path="/fishing/settle/:id" element={<FishingSettle />} />
          <Route path="/catches" element={<CatchList />} />
          <Route path="/catches/new" element={<CatchForm />} />
          <Route path="/recipes" element={<RecipeList />} />
          <Route path="/recipes/new" element={<RecipeForm />} />
          <Route path="/recipes/:id" element={<RecipeDetail />} />
          <Route path="/recipes/:id/edit" element={<RecipeForm />} />
          <Route path="/config" element={<SystemConfig />} />
        </Route>
      </Routes>
    </Router>
  );
}
