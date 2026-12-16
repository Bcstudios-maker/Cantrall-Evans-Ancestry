import { useContext, useEffect, useState } from 'react';



import '../styles/component_styles/AncestorCard.css'
import { Handle, Position } from '@xyflow/react';
import { Link } from 'react-router-dom';
import { structureDate } from '../utils/structureDate';
import AddAncestor from './Popups/AddAncestor';
import EditAncestor from './Popups/EditAncestor';
import DeleteModal from './Popups/DeleteModal';
import { GetAncestorImageLink } from '../utils/GetAncestorImageLink';
import { InFamilyTreeContext } from '../context/InFamilyTreeContext';

const AncestorCard = ({ data, isChild = false }) => {

    const inFamilyTree = useContext(InFamilyTreeContext);
    const [showAdd, setShowAdd] = useState(false);
    const [showEdit, setShowEdit] = useState(false);
    const [showDelete, setShowDelete] = useState(false);

    if (!data) return null;


    const user = JSON.parse(localStorage.getItem('user'));
    const isAdmin = user?.role?.toLowerCase() === 'admin' ? true : false;
    const birthDate = structureDate(data.date_of_birth);

    const ancestor_id = data.ancestor_id;

    const handleShowAdd = () => setShowAdd(true);
    const handleShowEdit = () => setShowEdit(true);
    const handleShowDelete = () => setShowDelete(true);
    const handleHide = () => {
        setShowAdd(false); setShowEdit(false); setShowDelete(false);
    };

    const ancestorImageLink = GetAncestorImageLink(data.ancestor_image, data.gender, inFamilyTree);

    let deathDate = null;
    if (data.date_of_death) {
        deathDate = structureDate(data.date_of_death);

    }


    return (

        <div className="ancestor-card" >
            <Link to={{ pathname: `/Ancestors/${ancestor_id}` }} state={data} style={{ textDecoration: 'none', width: "100%" }} >

                {(!isChild) && (<><Handle type='source' position={Position.Bottom} id={`as${ancestor_id}`} /><Handle type='target' position={Position.Top} id={`at${ancestor_id}`} /></>)}




                <div className="description-container">
                    <div className='ancestor-description'>
                        <h3>{data.first_name} {data.last_name}</h3>
                        <h4>ID: {data.ancestor_id}</h4>
                    </div>
                    <div className="ancestor-image" style={{ backgroundImage: `url(${ancestorImageLink})`, width: '6vw', height: '6vw', backgroundSize: 'cover', alignSelf: 'center', marginLeft: '10px', borderRadius: '0px' }}>
                    </div>
                    <div className='ancestor-dates'>
                        <p>Date of Birth: {birthDate}</p>
                        {data.date_of_death ? (<p>Date of Death: {deathDate}</p>) : (<p>Unknown</p>)}
                    </div>
                </div>
            </Link>

            <AddAncestor show={showAdd} handleHide={handleHide} ancestor={data} />
            <EditAncestor show={showEdit} handleHide={handleHide} ancestor={data} />
            <DeleteModal show={showDelete} handleHide={handleHide} data={data} />
            {isAdmin && (
                <div className='ancestor-buttons'>
                    <button className='ancestor-button' id='edit-ancestor' onClick={handleShowEdit}>✎</button>
                    <button className='ancestor-button' id='add-ancestor' style={{ fontSize: '2.292vw', paddingBottom: '10px' }} onClick={handleShowAdd}>+</button>
                    <button className='ancestor-button' id='remove-ancestor' onClick={handleShowDelete}>X</button>
                </div>
            )}
        </div>

    );
}

export default AncestorCard;