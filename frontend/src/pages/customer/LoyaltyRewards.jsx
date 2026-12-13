
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Gift,
  Star,
  TrendingUp,
  History,
  CalendarDays
} from "lucide-react";

import API from "../../services/api";
import "./LoyaltyRewards.css";

function LoyaltyRewards() {
  const navigate = useNavigate();

  const [loyaltyPoints, setLoyaltyPoints] = useState(0);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const customer = JSON.parse(
    localStorage.getItem("customer") ||
    sessionStorage.getItem("customer") ||
    "null"
  );

  const rewards = [
    {
      points: 10,
      discount: 2,
      title: "Bronze Reward"
    },
    {
      points: 15,
      discount: 3,
      title: "Silver Reward"
    },
    {
      points: 20,
      discount: 5,
      title: "Gold Reward"
    }
  ];

  // Load loyalty information
  const fetchLoyaltyDetails = async () => {
    try {
      setLoading(true);
      setError("");

      if (!customer?.id) {
        setError("Please log in to view your loyalty rewards.");
        return;
      }

      const response = await API.get(
        `/loyalty/customer/${customer.id}`
      );

      setLoyaltyPoints(response.data.loyaltyPoints || 0);
      setHistory(response.data.history || []);

    } catch (err) {
      console.error(
        "Error loading loyalty details:",
        err.response?.data || err
      );

      setError(
        err.response?.data?.message ||
        "Unable to load loyalty rewards."
      );

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLoyaltyDetails();
  }, []);

  // Find the next reward
  const nextReward = rewards.find(
    (reward) => loyaltyPoints < reward.points
  );

  const progressPercentage = nextReward
    ? Math.min(
        (loyaltyPoints / nextReward.points) * 100,
        100
      )
    : 100;

  const pointsRemaining = nextReward
    ? nextReward.points - loyaltyPoints
    : 0;

  // Format transaction date
  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  };

  // Navigate to services to make a booking
  const handleUseReward = (reward) => {
    navigate("/services", {
      state: {
        pointsToUse: reward.points,
        discountAmount: reward.discount
      }
    });
  };

  return (
    <div className="loyalty-page">
      <div className="loyalty-container">

        {/* Header */}
        <div className="loyalty-header">
          <Link to="/dashboard" className="loyalty-back">
            <ArrowLeft size={18} />
            Back to Dashboard
          </Link>

          <div className="loyalty-heading">
            <Gift size={34} />
            <h1>Loyalty & Rewards</h1>
          </div>

          <p>
            Earn points with every completed appointment
            and enjoy special discounts.
          </p>
        </div>

        {error && (
          <div className="loyalty-error">
            {error}
          </div>
        )}

        {loading ? (
          <div className="loyalty-loading">
            Loading your loyalty rewards...
          </div>
        ) : !error && (
          <>
            {/* Points Balance */}
            <div className="loyalty-balance-card">
              <div className="loyalty-balance-info">
                <span className="loyalty-small-title">
                  YOUR LOYALTY BALANCE
                </span>

                <h2>{loyaltyPoints}</h2>

                <p>
                  {loyaltyPoints === 1 ? "Point" : "Points"} available
                </p>
              </div>

              <div className="loyalty-balance-icon">
                <Star size={48} />
              </div>
            </div>

            {/* Progress */}
            <div className="loyalty-progress-card">
              <div className="loyalty-section-title">
                <TrendingUp size={22} />
                <h2>Your Reward Progress</h2>
              </div>

              {nextReward ? (
                <>
                  <div className="loyalty-progress-text">
                    <span>
                      {pointsRemaining} more{" "}
                      {pointsRemaining === 1 ? "point" : "points"} to
                      unlock {nextReward.discount} OMR discount
                    </span>

                    <strong>
                      {loyaltyPoints}/{nextReward.points}
                    </strong>
                  </div>

                  <div className="loyalty-progress-track">
                    <div
                      className="loyalty-progress-fill"
                      style={{
                        width: `${progressPercentage}%`
                      }}
                    />
                  </div>
                </>
              ) : (
                <>
                  <h3>Congratulations!</h3>
                  <p>
                    You have enough points to unlock all our rewards.
                  </p>

                  <div className="loyalty-progress-track">
                    <div
                      className="loyalty-progress-fill"
                      style={{ width: "100%" }}
                    />
                  </div>
                </>
              )}
            </div>

            {/* Available Rewards */}
            <div className="loyalty-rewards-section">
              <div className="loyalty-section-title">
                <Gift size={22} />
                <h2>Available Rewards</h2>
              </div>

              <p className="loyalty-section-description">
                Use your loyalty points to receive discounts
                on your salon bookings.
              </p>

              <div className="loyalty-rewards-grid">
                {rewards.map((reward, index) => {
                  const canRedeem =
                    loyaltyPoints >= reward.points;

                  return (
                    <div
                      className={`loyalty-reward-card ${
                        canRedeem ? "reward-unlocked" : ""
                      }`}
                      key={reward.points}
                    >
                      <div className="loyalty-reward-icon">
                        <Gift size={30} />
                      </div>

                      <span className="loyalty-reward-level">
                        {reward.title}
                      </span>

                      <h3>{reward.points} Points</h3>

                      <div className="loyalty-discount">
                        {reward.discount} OMR
                      </div>

                      <p>Discount on your booking</p>

                      {canRedeem ? (
                        <button
                          className="loyalty-redeem-button"
                          onClick={() => handleUseReward(reward)}
                        >
                          Use Reward
                        </button>
                      ) : (
                        <button
                          className="loyalty-locked-button"
                          disabled
                        >
                          Need{" "}
                          {reward.points - loyaltyPoints} More Points
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Points History */}
            <div className="loyalty-history-section">
              <div className="loyalty-section-title">
                <History size={22} />
                <h2>Points History</h2>
              </div>

              {history.length === 0 ? (
                <div className="loyalty-empty-history">
                  <CalendarDays size={38} />

                  <h3>No Points History Yet</h3>

                  <p>
                    Your earned and redeemed points will
                    appear here.
                  </p>
                </div>
              ) : (
                <div className="loyalty-history-list">
                  {history.map((item) => (
                    <div
                      className="loyalty-history-item"
                      key={item._id}
                    >
                      <div className="loyalty-history-icon">
                        {item.type === "Earned" ? (
                          <TrendingUp size={21} />
                        ) : (
                          <Gift size={21} />
                        )}
                      </div>

                      <div className="loyalty-history-info">
                        <h3>{item.type}</h3>

                        <p>{item.description}</p>

                        <span>
                          {formatDate(item.createdAt)}
                        </span>
                      </div>

                      <strong
                        className={`loyalty-history-points ${
                          item.type === "Redeemed"
                            ? "points-negative"
                            : "points-positive"
                        }`}
                      >
                        {item.type === "Redeemed" ? "-" : "+"}
                        {item.points}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* How It Works */}
            <div className="loyalty-how-section">
              <h2>How It Works</h2>

              <div className="loyalty-how-grid">
                <div>
                  <span>01</span>
                  <h3>Book a Service</h3>
                  <p>
                    Choose your favourite salon service.
                  </p>
                </div>

                <div>
                  <span>02</span>
                  <h3>Earn Points</h3>
                  <p>
                    Earn 1 point when your appointment is
                    completed and paid.
                  </p>
                </div>

                <div>
                  <span>03</span>
                  <h3>Enjoy Rewards</h3>
                  <p>
                    Redeem 10, 15, or 20 points for a discount.
                  </p>
                </div>
              </div>
            </div>

          </>
        )}
      </div>
    </div>
  );
}

export default LoyaltyRewards;
