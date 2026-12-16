export const GetAncestorImageLink = (imageLink, gender, isTreeAncestorTree) => {

    let ancestorImage = '';


    if (isTreeAncestorTree) {
        if (imageLink) {
            ancestorImage = `./${imageLink}`
        } else {
            if (gender === 'm') {
                ancestorImage = '../../src/assets/placeholders/male-placeholder-round.png';
            } else {
                ancestorImage = '../../src/assets/placeholders/female-placeholder-round.png';
            }
        }
    } else {
        if (imageLink) {
            ancestorImage = `${imageLink}`;
        } else {
            if (gender === 'm') {
                ancestorImage += '../src/assets/placeholders/male-placeholder-round.png';
            } else {
                ancestorImage += '../src/assets/placeholders/female-placeholder-round.png';
            }
        }
    }


    return ancestorImage;
}