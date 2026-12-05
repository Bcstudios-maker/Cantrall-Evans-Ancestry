export const GetAncestorImageLink = (imageLink, gender) => {

    let ancestorImage;

    if (imageLink) {
        ancestorImage = 'iom'
    } else {
        if (gender === 'm') {
            ancestorImage = '../src/assets/placeholders/male_placeholder.gif';
        } else {
            ancestorImage = '../src/assets/placeholders/female_placeholder.gif';
        }
    }

    return ancestorImage;
}