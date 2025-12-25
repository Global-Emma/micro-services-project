const Search = require('../models/Search');
const logger = require('../utils/searchLogger');

const searchController = async (req, res) => {
  logger.info('Search Endpoint Hit.....')
  try {
    const { query } = req.query;
    const searchResults = await Search.find(
    {
      $text: { $search: query },
    },
    {
      score: { $meta: 'textScore' },
    }
  ).sort({ score: { $meta: 'textScore' } }).limit(10);

    logger.info('Search Results Retrieved Successfully for query: %s', query);
    res.status(200).json({
      success: true,
      message: 'Search Results Retrieved Successfully',
      results: searchResults
    });
  } catch (error) {
    logger.error('Error occured During search operation:', error)
    res.status(500).json({
      success: false,
      message: 'Internal Error Occured During Search Operation'
    })
  }
}

module.exports = { searchController };