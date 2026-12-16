import { Link } from 'react-router-dom';
import '../styles/component_styles/TreeCard.css'

function TreeCard({ tree }) {

    const ImageHelper = (image_link) => {
        if (image_link === null || image_link === '' || String(image_link).length === 0) {
            return 'placeholder';
        } else {
            return image_link;
        }
    }

    const image_link = ImageHelper(tree.tree_image);

    console.log(image_link);


    return (
        <div className="card-content">
            <h2>{tree.family_name}</h2>
            <div className="tree-image" style={{ backgroundImage: `url(${image_link})` }}>
                {image_link != 'placeholder' ? null : (<p>Failed to Fetch Tree Image</p>)}
            </div>
            <div className="tree-info">
                {tree.tree_info ? (<p>{tree.tree_info}</p>) : (<p>Tree Information Could Not Be Loaded</p>)}
            </div>
            <div className="tree-buttons">
                <Link to={{ pathname: `/Trees/Ancestors/${tree.tree_id}` }} style={{ textDecoration: 'none', alignSelf: 'center' }}><button className='tree-button' id='view-tree' alt='View Tree' >⌕</button></Link>
            </div>
        </div>
    );
}

export default TreeCard;