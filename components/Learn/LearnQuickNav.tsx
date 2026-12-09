/** The Learn page's sections as links, over its first section. */
export const LearnQuickNav: React.FC = () => {
  return (
    <div>
      <h3 className="font-semibold mb-4">Quick Navigation</h3>
      <nav aria-label="Quick navigation" className="space-y-2">
        <a href="#overview" className="block text-sm text-gray-600 hover:text-indigo-600">
          Overview
        </a>
        <a href="#problems" className="block text-sm text-gray-600 hover:text-indigo-600">
          Current Challenges
        </a>
        <a href="#researchcoin" className="block text-sm text-gray-600 hover:text-indigo-600">
          ResearchCoin (RSC)
        </a>
        <div className="pl-4 space-y-2">
          <a href="#token-overview" className="block text-sm text-gray-500 hover:text-indigo-600">
            Token Overview
          </a>
          <a href="#token-purpose" className="block text-sm text-gray-500 hover:text-indigo-600">
            Why Include a Token?
          </a>
        </div>
        <a href="#solution" className="block text-sm text-gray-600 hover:text-indigo-600">
          Our Solution
        </a>
      </nav>
    </div>
  );
};
