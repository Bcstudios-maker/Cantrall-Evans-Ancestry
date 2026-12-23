import NavBar from "../Components/NavBar";
import Topic from "../Components/Topic";
import '../styles/page_styles/Library.css';

function Library() {

    const topicDatagrams = [{ topic_id: 1, topic_name: 'Documents' }, { topic_id: 1, topic_name: 'Documents' }, { topic_id: 1, topic_name: 'Documents' }];
    return (
        <>
            <NavBar />
            <div className="library-container">
                <h1>LIBRARY</h1>
                <div className="topics-container">
                    {
                        topicDatagrams.map((topic) => (<Topic topicData={topic} key={topic.topic_id}/>))
                    }
                </div>
            </div>
        </>
    );
}
export default Library;