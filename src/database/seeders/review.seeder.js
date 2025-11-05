/**
 * Review Seeder
 * Seeds sample product reviews with sentiment analysis
 */

const Review = require('../../models/review.model');
const { logger } = require('../../utils/logger');

const reviewTemplates = [
  {
    text: 'Excellent product! Highly recommended. Fast delivery and great quality.',
    rating: 5,
    sentiment: 'positive',
    score: 0.9,
    keywords: ['excellent', 'recommended', 'fast', 'quality'],
  },
  {
    text: 'Good value for money. Performance is decent but battery could be better.',
    rating: 4,
    sentiment: 'positive',
    score: 0.6,
    keywords: ['value', 'money', 'performance', 'battery'],
  },
  {
    text: 'Average product. Nothing special but does the job.',
    rating: 3,
    sentiment: 'neutral',
    score: 0,
    keywords: ['average', 'decent'],
  },
  {
    text: 'Disappointed with the quality. Pictures were misleading.',
    rating: 2,
    sentiment: 'negative',
    score: -0.7,
    keywords: ['disappointed', 'quality', 'misleading'],
    primary_negative_reason: 'quality',
  },
  {
    text: 'Terrible experience. Product arrived damaged and seller was not helpful.',
    rating: 1,
    sentiment: 'negative',
    score: -0.9,
    keywords: ['terrible', 'damaged', 'not helpful'],
    primary_negative_reason: 'delivery',
  },
  {
    text: 'Amazing phone! Camera quality is outstanding and battery life is great.',
    rating: 5,
    sentiment: 'positive',
    score: 0.95,
    keywords: ['amazing', 'camera', 'outstanding', 'battery'],
  },
  {
    text: 'Works perfectly. Good build quality and fast shipping to Lahore.',
    rating: 5,
    sentiment: 'positive',
    score: 0.85,
    keywords: ['perfectly', 'quality', 'fast shipping'],
  },
  {
    text: 'Not worth the price. Found better alternatives at lower cost.',
    rating: 2,
    sentiment: 'negative',
    score: -0.6,
    keywords: ['not worth', 'price', 'expensive'],
    primary_negative_reason: 'price',
  },
];

const generateReviews = (products) => {
  const reviews = [];
  const pakistaniNames = [
    'Ahmed Ali', 'Fatima Khan', 'Hassan Raza', 'Ayesha Malik',
    'Usman Tariq', 'Zainab Hassan', 'Bilal Ahmed', 'Sana Iqbal',
    'Farhan Sheikh', 'Mariam Abbas', 'Kamran Hussain', 'Rabia Shahid',
    'Imran Malik', 'Hina Aziz', 'Asad Mehmood', 'Samina Younas',
  ];

  products.forEach((product) => {
    // Generate 5-15 reviews per product
    const reviewCount = 5 + Math.floor(Math.random() * 10);
    
    for (let i = 0; i < reviewCount; i++) {
      const template = reviewTemplates[Math.floor(Math.random() * reviewTemplates.length)];
      const reviewerName = pakistaniNames[Math.floor(Math.random() * pakistaniNames.length)];
      
      // Random date in the last 6 months
      const reviewDate = new Date();
      reviewDate.setDate(reviewDate.getDate() - Math.floor(Math.random() * 180));
      
      reviews.push({
        product_id: product._id,
        reviewer_name: reviewerName,
        rating: template.rating,
        text: template.text,
        review_date: reviewDate,
        helpful_votes: Math.floor(Math.random() * 50),
        verified_purchase: Math.random() > 0.3, // 70% verified
        images: Math.random() > 0.7 ? ['https://example.com/review-img.jpg'] : [],
        sentiment_analysis: {
          sentiment: template.sentiment,
          score: template.score,
          keywords: template.keywords,
          primary_negative_reason: template.primary_negative_reason || null,
          is_likely_fake: Math.random() > 0.95, // 5% potentially fake
          needs_analysis: false,
        },
      });
    }
  });

  return reviews;
};

const seedReviews = async (products) => {
  try {
    logger.info('🌱 Seeding reviews...');

    // Clear existing reviews
    await Review.deleteMany({});

    // Generate and insert reviews
    const reviews = generateReviews(products);
    const createdReviews = await Review.insertMany(reviews);

    logger.info(`✅ Successfully seeded ${createdReviews.length} reviews`);
    
    // Update product review metrics
    logger.info('📊 Updating product review metrics...');
    for (const product of products) {
      const productReviews = createdReviews.filter(r => r.product_id.equals(product._id));
      
      if (productReviews.length > 0) {
        const avgRating = productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length;
        const positiveCount = productReviews.filter(r => r.rating >= 4).length;
        const positivePercent = (positiveCount / productReviews.length) * 100;
        
        await product.updateOne({
          average_rating: Math.round(avgRating * 10) / 10,
          review_count: productReviews.length,
          positive_percent: Math.round(positivePercent),
        });
      }
    }

    logger.info('✅ Product review metrics updated');
    return createdReviews;
  } catch (error) {
    logger.error('Error seeding reviews:', error);
    throw error;
  }
};

module.exports = { seedReviews };
