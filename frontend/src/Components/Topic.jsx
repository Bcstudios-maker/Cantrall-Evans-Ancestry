import { useEffect, useState } from 'react';
import DocumentCard from './DocumentCard';
import '../styles/component_styles/Topic.css'
import { getTopicInformation } from '../middleware/api';


function Topic({ topicData }) {

    const [open, setOpen] = useState(false);
    const [index, setIndex] = useState(0);
    const [isClicked, setIsClicked] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const PAGE_SIZE = 5;

    const [topicInfo, setTopicInfo] = useState([]);

    const [currentInfo, setCurrentInfo] = useState([]);




    useEffect(() => {

        const SetCurrentInfo = () => {
            setIndex((prev) => prev + PAGE_SIZE >= topicInfo.length ? 0 : prev + PAGE_SIZE);
            setCurrentInfo(topicInfo.slice(index, index + PAGE_SIZE));
        }

        const loadTopicInformation = async () => {
            try {
                const topicInformation = await getTopicInformation({ topic_id: topicData.topic_id, permission_level: 1 });
                setTopicInfo(topicInformation);
                SetCurrentInfo();
                console.log(topicInfo);
            } catch (e) {
                setError(e);
                console.log(e.message);
            } finally {
                setLoading(false);
            }
        }

        loadTopicInformation();
    }, [open, isClicked]);
    return (
        <div className="topic-container">
            <div className='topic-heading'>
                <button className="open-topic" onClick={() => { setOpen(!open); }}>{open ? '^' : '˅'}</button>
                <h1>{topicData.topic_name}</h1>
            </div>
            <div className='topic-content'>
                {open && (
                    <>
                        <div className='topic-content-grid'>
                            {currentInfo.map((info) => (<DocumentCard document={info} key={info.info_id} user={{ user_id: 16, username: 'TestUser', role: 'Viewer' }} />))}
                        </div>
                        {topicInfo.length > PAGE_SIZE &&
                            (
                                <button className='show-more-topic-info' type='button' onClick={setIsClicked(!isClicked)}>
                                    SHOW MORE
                                </button>
                            )

                        }
                    </>
                )}
            </div>
        </div>
    );
}

export default Topic;