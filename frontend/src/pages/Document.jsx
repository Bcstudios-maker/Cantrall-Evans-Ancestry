import { RPProvider, RPLayout, RPPages, RPConfig } from '@react-pdf-kit/viewer'
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import NavBar from '../Components/NavBar';
import '../styles/page_styles/Document.css'

const CheckFilePath = async (filePath, siganl) => {
    try {
        let response = await fetch(filePath, { method: 'HEAD', signal });
        return response.ok;
    } catch (e) {
        if (e.name === 'AbortError') throw e;
        return false;
    }
}

function Document() {

    const { state: documentData } = useLocation();
    const [canEmbed, setCanEmbed] = useState(null);

    useEffect(() => {
        if (!documentData?.filePath) {
            setCanEmbed(false);
            return;
        }

        const controller = new AbortController();
        setCanEmbed(null);

        CheckFilePath(documentData.filepath, controller.signal).then(setCanEmbed).catch((err) => { if (err.name !== 'AbortError') setCanEmbed(false); });

        return () => controller.abort();
    }, [documentData?.filepath]);

    if (!documentData) return <p>No valid document selected.</p>;
    if (canEmbed === null) return <p>Checking document…</p>;

    return (
        <>
            <NavBar />
            <section className='document-info-container'>
                {
                    !canEmbed ?
                        (
                            <div className='cant-embed-container'>
                                <h1>{documentData.filename}</h1>
                                <p>This document cannot be embeded, due to host CORS restrictions.</p>
                                <button className='open-original-content'>
                                    <Link to={documentData.filepath}>
                                        Open Original Content
                                    </Link>
                                </button>

                            </div>
                        ) :
                        (
                            <div className='can-embed-container'>
                                <h1>{documentData.filename}</h1>
                                <RPConfig>
                                    <RPProvider src={documentData.filepath}>
                                        <RPLayout
                                            toolbar
                                            style={{ height: '800px', justifySelf: 'center', width: '95%', marginTop: '50px' }}
                                        >
                                            <RPPages />
                                        </RPLayout>
                                    </RPProvider>
                                </RPConfig>
                            </div>
                        )
                }
            </section>
        </>
    );
}

export default Document;