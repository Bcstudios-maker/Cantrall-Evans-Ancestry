import { useEffect, useState } from "react";
import NavBar from "../Components/NavBar";
import Topic from "../Components/Topic";
import '../styles/page_styles/Library.css';
import { getTopics } from "../middleware/api";

function Library() {

    const [topicDatagrams, setTopicDatagrams] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const loadTopics = async () => {
            try {
                // Replace this with useContext for user permission_level;
                const topicData = await getTopics({ permission_level: 1 });
                setTopicDatagrams(topicData);
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }

        }

        loadTopics();
    }, [topicDatagrams.length]);

    console.log(topicDatagrams);
    return (
        <>
            <NavBar />
            <div className="library-container">
                <h1>LIBRARY</h1>
                <div className="topics-container">
                    {
                        topicDatagrams.map((topic) => (<Topic topicData={{topic_id: topic.topic_id, topic_name: topic.topic_name}} key={topic.topic_id}/>))
                    }
                </div>
            </div>
        </>
    );
}
export default Library;