import { ProjectDashboard } from "./components/project-dashboard";
import { sasConfig } from "./components/project-dashboard/configs/sas";

export default function App() {
  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      <ProjectDashboard config={sasConfig} />
    </div>
  );
}
