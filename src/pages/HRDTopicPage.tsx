import DisciplineTopicPage from "@/components/DisciplineTopicPage";
import { hrdTopics } from "@/lib/hrdTopics";

const HRDTopicPage = () => (
  <DisciplineTopicPage
    subject="hrd"
    topics={hrdTopics}
    backLink="/hrd"
    backLabel="All HRD Topics"
    routePrefix="hrd"
  />
);

export default HRDTopicPage;
