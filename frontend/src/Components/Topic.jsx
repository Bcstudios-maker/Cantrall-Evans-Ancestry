import { useState } from 'react';
import DocumentCard from './DocumentCard';
import '../styles/component_styles/Topic.css'


function Topic({ topicData }) {

    const [open, setOpen] = useState(false);
    const topicInfo = [
        { info_id: 1, filepath: 'C:/ASD', filename: 'wowza', ancestor_id: null, date_added: "2026-10-06 16:26:15.791979", image_path: null, topic_id: 1, info_description: null, role_required: 'v' },
        { info_id: 2, filepath: 'C:/ABCD', filename: 'wowza2', asncestor_id: null, date_added: "2026-10-06 16:25:15.619934", image_path: null, topic_id: 1, info_description: null, role_required: 'v' },
        { info_id: 1, filepath: 'C:/ASD', filename: 'wowza', ancestor_id: null, date_added: "2026-10-06 16:26:15.791979", image_path: null, topic_id: 1, info_description: null, role_required: 'v' },

    ];

    console.log(topicData);

    return (
        <div className="topic-container">
            <div className='topic-heading'>
                <button className="open-topic" onClick={() => { setOpen(!open) }}>{open ? '^' : '˅'}</button>
                <h1>{topicData.topic_name}</h1>
            </div>
            <div className='topic-content'>
                {open && (<>{topicInfo.map((i) => (<DocumentCard key={i.info_id} document={i} user={{ id: 16, username: 'TestUser', role: 'viewer' }} />))}</>)}
            </div>
        </div>
    );
}

export default Topic;