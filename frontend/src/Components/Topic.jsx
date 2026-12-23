import { useEffect, useState } from 'react';
import DocumentCard from './DocumentCard';
import '../styles/component_styles/Topic.css'


function Topic({topicData}) {

    const [open, setOpen] = useState(false);
    const [index, setIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const topicInfo = [
        { info_id: 1, filepath: 'C:/ASD', filename: 'wowza1', ancestor_id: null, date_added: "2026-10-06 16:26:15.791979", image_path: null, topic_id: 1, info_description: null, role_required: 'v' },
        { info_id: 2, filepath: 'C:/ABCD', filename: 'wowza2', ancestor_id: null, date_added: "2026-10-06 16:25:15.619934", image_path: null, topic_id: 1, info_description: null, role_required: 'v' },
        { info_id: 3, filepath: 'C:/ASD', filename: 'wowza3', ancestor_id: null, date_added: "2026-10-06 16:26:15.791979", image_path: null, topic_id: 1, info_description: null, role_required: 'v' },
        { info_id: 4, filepath: 'C:/ASD', filename: 'wowza4', ancestor_id: null, date_added: "2026-10-06 16:26:15.791979", image_path: null, topic_id: 1, info_description: null, role_required: 'v' },
        { info_id: 5, filepath: 'C:/ABCD', filename: 'wowza5', ancestor_id: null, date_added: "2026-10-06 16:25:15.619934", image_path: null, topic_id: 1, info_description: null, role_required: 'v' },
        { info_id: 6, filepath: 'C:/ASD', filename: 'wowza6', ancestor_id: null, date_added: "2026-10-06 16:26:15.791979", image_path: null, topic_id: 1, info_description: null, role_required: 'v' },
        { info_id: 7, filepath: 'C:/ASD', filename: 'wowza7', ancestor_id: null, date_added: "2026-10-06 16:26:15.791979", image_path: null, topic_id: 2, info_description: null, role_required: 'v' },
        { info_id: 8, filepath: 'C:/ABCD', filename: 'wowza8', ancestor_id: null, date_added: "2026-10-06 16:25:15.619934", image_path: null, topic_id: 2, info_description: null, role_required: 'v' },
        { info_id: 9, filepath: 'C:/ASD', filename: 'wowza9', ancestor_id: null, date_added: "2026-10-06 16:26:15.791979", image_path: null, topic_id: 2, info_description: null, role_required: 'v' },

    ];

    const PAGE_SIZE = 5;
    const currentInfo = topicInfo.slice(index, index + PAGE_SIZE);

    const SetCurrentInfo = () => {
        setIndex((prev) => prev + PAGE_SIZE >= topicInfo.length ? 0 : prev + PAGE_SIZE);
    }






    return (
        <div className="topic-container">
            <div className='topic-heading'>
                <button className="open-topic" onClick={() => { setOpen(!open) }}>{open ? '^' : '˅'}</button>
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
                                <button className='show-more-topic-info' type='button' onClick={SetCurrentInfo}>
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