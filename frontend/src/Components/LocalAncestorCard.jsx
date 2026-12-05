import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Link } from "react-router-dom";
import '../styles/component_styles/LocalAncestorCard.css'
import { GetAncestorImageLink } from "../utils/GetAncestorImageLink";

function LocalAncestorCard({ ancestorData, relation_type, currentAncestorGender }) {

    const [relation, setRelation] = useState('');

    const ancestorImageLink = GetAncestorImageLink(ancestorData.ancestor_image, ancestorData.gender);

    useEffect(() => {

        const SetRelation = () => {
            switch (relation_type) {
                case 'child':
                    if (currentAncestorGender === 'm') {
                        setRelation('Father');
                    } else {
                        setRelation('Mother');
                    }
                    break;
                case 'parent':
                    if (currentAncestorGender === 'm') {
                        setRelation('Son');
                    } else {
                        setRelation('Daughter');
                    }
                    break;
                case 'spouse':
                    if (currentAncestorGender === 'm') {
                        setRelation('Husband');
                    } else {
                        setRelation('Wife');
                    }
                    break;
                default:
                    console.log('Failed to determine relation.');
                    break;
            }
        }

        SetRelation();

    }, [ancestorData])

    return (
        <Link to={{pathname: `/Ancestors/${ancestorData.ancestor_id}`}} state={ancestorData} style={{textDecoration: 'none'}}>
            <div className='local-ancestor-card' style={{ backgroundColor: ancestorData.gender === 'm' ? 'rgba(242, 241, 255, 1)' : 'rgba(255, 238, 238, 1)'}}>
                <p>{String(relation)} of</p>
                <div className="local-ancestor-image" style={{ backgroundImage: `url(${ancestorImageLink})`, width: '3.906vw', height: '5.208vw', backgroundSize: 'cover', alignSelf: 'center', borderRadius: '5px' }}></div>
                <p>{ancestorData.first_name} {ancestorData.last_name}</p>
            </div>
        </Link>
    );
}

export default LocalAncestorCard;