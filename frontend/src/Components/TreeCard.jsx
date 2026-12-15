import { Link } from 'react-router-dom';
import '../styles/component_styles/TreeCard.css'

function TreeCard({ tree }) {

    console.log(tree);
    return (
        <div className="card-content">
            <h2>{tree.family_name}</h2>
            <div className="tree-image" style={{backgroundImage: `url(../src/assets/Cantrell.png)`}}>
                Image Placeholder
            </div>
            <div className="tree-info">
                Tree information placeholder
            </div>
            <div className="tree-buttons">
                <Link to={{pathname: `/Trees/Ancestors/${tree.tree_id}`}} style={{textDecoration: 'none', alignSelf: 'center'}}><button className='tree-button' id='view-tree' alt='View Tree' >⌕</button></Link>
            </div>
        </div>
    );
}

export default TreeCard;